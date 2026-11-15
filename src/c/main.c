/* Einkaufsroute für die Pebble – Teil auf der Uhr.
 *
 * Zeigt eine geteilte Liste der Einkaufsroute. Das Handy (src/pkjs/index.js) holt die Liste aus dem Internet und
 * schickt sie fertig sortiert in Abschnitten (Kategorien bzw. Abschnitte der einfachen Liste, zuletzt „Erledigt“).
 *
 * Bedienung:
 *   Hoch/Runter      blättern
 *   Mitte            Eintrag abhaken (nochmal = Haken weg); auf „Hinzufügen“: diktieren;
 *                    auf „Erledigt (n)“: auf- und zuklappen (beim Start zu, wie in der App)
 *   Mitte lang       neu laden
 *
 * Oberste Zeile(n): „Hinzufügen“ (nur Uhren mit Mikrofon) und, wenn nichts auf der Liste steht, ein Hinweis.
 * Nachrichten-Aufbau: siehe Kopfkommentar in src/pkjs/index.js.
 */
#include <pebble.h>

enum { CMD_BEGIN = 1, CMD_SEC = 2, CMD_ITEM = 3, CMD_END = 4, CMD_STATUS = 5,
       CMD_LOAD = 10, CMD_CHECK = 11, CMD_ADD = 12 };

#if defined(PBL_PLATFORM_APLITE)
  #define MAX_ITEMS 60
#else
  #define MAX_ITEMS 150
#endif
#define MAX_SECS 24
#define ID_LEN 21
#define NAME_LEN 64
#define SEC_LEN 28
#define TEXT_LEN 32
#define INFO_LEN 40

#if defined(PBL_MICROPHONE)
  #define HAS_MIC 1
#else
  #define HAS_MIC 0
#endif

#define HL_BG PBL_IF_COLOR_ELSE(GColorMidnightGreen, GColorBlack)
#define MARGIN_L PBL_IF_ROUND_ELSE(24, 5)
#define MARGIN_R PBL_IF_ROUND_ELSE(20, 4)
#define BOX 14
// Zeilen „Hinzufügen“ und Hinweis: Die großen Uhren (Time 2) zeichnen sie mit größerer Schrift
#if PBL_DISPLAY_HEIGHT >= 228
  #define TOP_H 54
#else
  #define TOP_H 44
#endif

typedef struct {
  char id[ID_LEN];
  char name[NAME_LEN];
  uint8_t sec;
  bool done;
} Item;

typedef struct {
  char title[TEXT_LEN], info[INFO_LEN], hint[INFO_LEN];
  char secs[MAX_SECS][SEC_LEN];
  int nsecs;
  int fold;  // Abschnitt zum Auf- und Zuklappen („Erledigt“), -1 = keiner
  Item *items;
  int n, cap;
} ListData;

static Window *s_win;
static MenuLayer *s_menu;
static ListData s_cur, s_new;  // s_new füllt sich während der Übertragung, bei END wird getauscht
static bool s_receiving, s_first = true, s_fold_open;
static int s_sec_start[MAX_SECS], s_sec_cnt[MAX_SECS];
static char s_status[TEXT_LEN];
static GFont s_font;

// Texte auf der Uhr: Sprache aus den Einstellungen am Handy (kommt mit jeder Liste, BEGIN Lang, und wird gemerkt);
// vor der ersten Liste die Sprache der Uhr. Alle anderen Texte schickt das Handy fertig übersetzt.
typedef struct { const char *add, *dictate, *loading, *saving, *heard_none, *dict_fail, *no_mic; } Texts;
static const Texts TXT_DE = { "+ Hinzufügen", "Diktieren", "Lade …", "Speichere …", "Nichts gehört", "Diktieren geht nicht", "Kein Mikrofon" };
static const Texts TXT_EN = { "+ Add", "Dictate", "Loading …", "Saving …", "Nothing heard", "Dictation failed", "No microphone" };
static const Texts *s_txt = &TXT_DE;
#define PERSIST_LANG 1  // gemerkte Sprache: 0 = Deutsch, 1 = Englisch

// ---------- Hilfen ----------
static void copy_str(char *dst, size_t n, DictionaryIterator *it, uint32_t key) {
  Tuple *t = dict_find(it, key);
  if (t && t->type == TUPLE_CSTRING) { strncpy(dst, t->value->cstring, n - 1); dst[n - 1] = '\0'; }
  else dst[0] = '\0';
}
static int get_int(DictionaryIterator *it, uint32_t key, int def) {
  Tuple *t = dict_find(it, key);
  return t ? (int)t->value->int32 : def;
}
static int find_id(const ListData *l, const char *id) {
  for (int i = 0; i < l->n; i++) if (strcmp(l->items[i].id, id) == 0) return i;
  return -1;
}
// Oberste Zeilen: „Hinzufügen“ (mit Mikrofon) und ein Hinweis, wenn das Handy einen schickt (z. B. „Alles erledigt“)
static int top_rows(void) { return HAS_MIC + (s_cur.info[0] ? 1 : 0); }

// Aufklappbarer Abschnitt: Seine erste Zeile ist der Schalter „Erledigt (n)“, die Einträge folgen nur, wenn er offen ist.
static bool is_fold(int sec) { return sec == s_cur.fold; }
// Eintrag zu einer Zeile der Liste (Abschnitt ab 1); NULL = Schalter-Zeile
static Item *item_at(const MenuIndex *idx) {
  int sec = idx->section - 1;
  if (is_fold(sec)) return idx->row == 0 ? NULL : &s_cur.items[s_sec_start[sec] + idx->row - 1];
  return &s_cur.items[s_sec_start[sec] + idx->row];
}

// ---------- Nachrichten an das Handy (kleine Warteschlange, eine nach der anderen) ----------
typedef struct { uint8_t cmd; bool done; char id[ID_LEN]; char text[200]; } Out;
#define OUT_MAX 8
static Out s_out[OUT_MAX];
static int s_out_head, s_out_n, s_out_tries;
static bool s_out_busy;

static void pump(void);
static void pump_cb(void *ctx) { pump(); }
static void pump(void) {
  if (s_out_busy || s_out_n == 0) return;
  DictionaryIterator *it;
  if (app_message_outbox_begin(&it) != APP_MSG_OK) { app_timer_register(300, pump_cb, NULL); return; }
  Out *o = &s_out[s_out_head];
  dict_write_uint8(it, MESSAGE_KEY_Cmd, o->cmd);
  if (o->cmd == CMD_CHECK) { dict_write_cstring(it, MESSAGE_KEY_Id, o->id); dict_write_uint8(it, MESSAGE_KEY_Done, o->done ? 1 : 0); }
  if (o->cmd == CMD_ADD) dict_write_cstring(it, MESSAGE_KEY_Text, o->text);
  if (app_message_outbox_send() == APP_MSG_OK) s_out_busy = true;
  else app_timer_register(300, pump_cb, NULL);
}
static void out_pop(void) { s_out_head = (s_out_head + 1) % OUT_MAX; s_out_n--; s_out_tries = 0; }
static void outbox_sent(DictionaryIterator *it, void *ctx) { s_out_busy = false; out_pop(); pump(); }
static void outbox_failed(DictionaryIterator *it, AppMessageResult r, void *ctx) {
  s_out_busy = false;
  if (++s_out_tries > 3) out_pop();
  app_timer_register(500, pump_cb, NULL);
}
static void send_cmd(uint8_t cmd, const char *id, bool done, const char *text) {
  if (s_out_n == OUT_MAX) return;  // voll: geht verloren, kommt praktisch nicht vor
  Out *o = &s_out[(s_out_head + s_out_n) % OUT_MAX];
  o->cmd = cmd; o->done = done;
  strncpy(o->id, id ? id : "", ID_LEN - 1); o->id[ID_LEN - 1] = '\0';
  strncpy(o->text, text ? text : "", sizeof(o->text) - 1); o->text[sizeof(o->text) - 1] = '\0';
  s_out_n++;
  pump();
}

#if HAS_MIC  // nur fürs Diktieren gebraucht
static void set_status(const char *s) {
  strncpy(s_status, s, TEXT_LEN - 1); s_status[TEXT_LEN - 1] = '\0';
  menu_layer_reload_data(s_menu);
}
#endif

// ---------- Neue Liste übernehmen ----------
static MenuIndex index_of(int j) {
  int sec = s_cur.items[j].sec, row = j - s_sec_start[sec];
  if (is_fold(sec)) row = s_fold_open ? row + 1 : 0;  // zugeklappt: auf dem Schalter landen
  return (MenuIndex) { .section = 1 + sec, .row = row };
}

static void commit(void) {
  // Merken, wo man gerade ist. Auf einem offenen Eintrag: derselbe Eintrag, oder (wenn er inzwischen erledigt ist)
  // der nächste offene darunter. Im aufgeklappten „Erledigt“: derselbe Eintrag. Auf dem Schalter: der Schalter.
  MenuIndex sel = menu_layer_get_selected_index(s_menu);
  char want[ID_LEN] = "";
  bool in_list = sel.section > 0 && s_cur.items && sel.section - 1 < s_cur.nsecs;
  Item *cur = in_list ? item_at(&sel) : NULL;
  bool on_toggle = in_list && !cur;
  if (cur) {
    int j = find_id(&s_new, cur->id);
    if (is_fold(cur->sec) && j >= 0 && s_new.items[j].done) strcpy(want, cur->id);
    else {
      for (int i = cur - s_cur.items; i < s_cur.n; i++) {
        j = find_id(&s_new, s_cur.items[i].id);
        if (j >= 0 && !s_new.items[j].done) { strcpy(want, s_cur.items[i].id); break; }
      }
    }
  }

  free(s_cur.items);
  s_cur = s_new;
  s_new.items = NULL; s_new.n = s_new.cap = 0;
  s_receiving = false;

  for (int k = 0; k < MAX_SECS; k++) { s_sec_start[k] = 0; s_sec_cnt[k] = 0; }
  for (int i = 0; i < s_cur.n; i++) {
    int sec = s_cur.items[i].sec;
    if (sec >= s_cur.nsecs) sec = s_cur.items[i].sec = s_cur.nsecs ? s_cur.nsecs - 1 : 0;
    if (s_sec_cnt[sec]++ == 0) s_sec_start[sec] = i;
  }
  if (s_cur.nsecs == 0 && s_cur.n) s_cur.nsecs = 1;
  if (s_cur.fold >= s_cur.nsecs) s_cur.fold = -1;

  menu_layer_reload_data(s_menu);

  MenuIndex to = sel;
  bool move = true;
  int j = want[0] ? find_id(&s_cur, want) : -1;
  if (j >= 0) to = index_of(j);
  else if (on_toggle && s_cur.fold >= 0) to = (MenuIndex) { 1 + s_cur.fold, 0 };
  else if (in_list || s_first || sel.row >= top_rows()) {
    // erster offener Eintrag (beim Start gleich auf der Liste statt auf „Hinzufügen“), sonst die oberste Zeile
    for (int i = 0; i < s_cur.n; i++) if (!s_cur.items[i].done) { j = i; break; }
    if (j >= 0) to = index_of(j);
    else if (top_rows() > 0) to = (MenuIndex) { 0, 0 };
    else if (s_cur.fold >= 0) to = (MenuIndex) { 1 + s_cur.fold, 0 };
    else if (s_cur.n) to = index_of(0);
  } else move = false;
  if (move) menu_layer_set_selected_index(s_menu, to, MenuRowAlignCenter, false);
  if (s_cur.n) s_first = false;
}

static void inbox_received(DictionaryIterator *it, void *ctx) {
  switch (get_int(it, MESSAGE_KEY_Cmd, 0)) {
    case CMD_BEGIN: {
      int cnt = get_int(it, MESSAGE_KEY_Count, 0);
      if (cnt > MAX_ITEMS) cnt = MAX_ITEMS;
      if (cnt < 0) cnt = 0;
      free(s_new.items);
      s_new.items = cnt ? malloc(cnt * sizeof(Item)) : NULL;
      s_new.cap = s_new.items ? cnt : 0;
      s_new.n = 0; s_new.nsecs = 0; s_new.fold = -1;
      copy_str(s_new.title, TEXT_LEN, it, MESSAGE_KEY_Title);
      copy_str(s_new.info, INFO_LEN, it, MESSAGE_KEY_Info);
      copy_str(s_new.hint, INFO_LEN, it, MESSAGE_KEY_Hint);
      Tuple *lang = dict_find(it, MESSAGE_KEY_Lang);
      if (lang) {
        s_txt = lang->value->int32 ? &TXT_EN : &TXT_DE;
        persist_write_int(PERSIST_LANG, lang->value->int32 ? 1 : 0);
      }
      s_receiving = true;
      break;
    }
    case CMD_SEC: {
      int i = get_int(it, MESSAGE_KEY_Idx, -1);
      if (!s_receiving || i < 0 || i >= MAX_SECS) break;
      copy_str(s_new.secs[i], SEC_LEN, it, MESSAGE_KEY_Name);
      if (i + 1 > s_new.nsecs) s_new.nsecs = i + 1;
      if (get_int(it, MESSAGE_KEY_Done, 0)) s_new.fold = i;
      break;
    }
    case CMD_ITEM: {
      int i = get_int(it, MESSAGE_KEY_Idx, -1);
      if (!s_receiving || i < 0 || i >= s_new.cap) break;
      Item *x = &s_new.items[i];
      copy_str(x->id, ID_LEN, it, MESSAGE_KEY_Id);
      copy_str(x->name, NAME_LEN, it, MESSAGE_KEY_Name);
      int sec = get_int(it, MESSAGE_KEY_Sec, 0);
      x->sec = (sec >= 0 && sec < MAX_SECS) ? sec : 0;
      x->done = get_int(it, MESSAGE_KEY_Done, 0) != 0;
      if (i + 1 > s_new.n) s_new.n = i + 1;
      break;
    }
    case CMD_END:
      if (s_receiving) commit();
      break;
    case CMD_STATUS:
      copy_str(s_status, TEXT_LEN, it, MESSAGE_KEY_Status);
      menu_layer_reload_data(s_menu);
      break;
  }
}

// ---------- Diktieren ----------
#if HAS_MIC
static DictationSession *s_dict;
static void dict_done(DictationSession *s, DictationSessionStatus st, char *text, void *ctx) {
  if (st == DictationSessionStatusSuccess && text && text[0]) { send_cmd(CMD_ADD, NULL, false, text); set_status(s_txt->saving); }
  else if (st == DictationSessionStatusFailureNoSpeechDetected) set_status(s_txt->heard_none);
  else if (st == DictationSessionStatusFailureConnectivityError || st == DictationSessionStatusFailureDisabled ||
           st == DictationSessionStatusFailureInternalError || st == DictationSessionStatusFailureRecognizerError) set_status(s_txt->dict_fail);
  // abgelehnt oder abgebrochen: nichts tun
}
static void start_dictation(void) {
  if (!s_dict) s_dict = dictation_session_create(200, dict_done, NULL);
  if (!s_dict) { set_status(s_txt->no_mic); return; }
  dictation_session_enable_confirmation(s_dict, true);
  dictation_session_start(s_dict);
}
#endif

// ---------- Liste (MenuLayer) ----------
static uint16_t num_sections(MenuLayer *m, void *ctx) { return 1 + s_cur.nsecs; }
static uint16_t num_rows(MenuLayer *m, uint16_t sec, void *ctx) {
  if (sec == 0) return top_rows();
  if (is_fold(sec - 1)) return 1 + (s_fold_open ? s_sec_cnt[sec - 1] : 0);
  return s_sec_cnt[sec - 1];
}

static int16_t header_height(MenuLayer *m, uint16_t sec, void *ctx) {
  if (sec == 0) return MENU_CELL_BASIC_HEADER_HEIGHT;
  if (s_cur.secs[sec - 1][0] && !is_fold(sec - 1)) return MENU_CELL_BASIC_HEADER_HEIGHT;  // der Schalter ist selbst die Überschrift
  return 0;
}
static void draw_header(GContext *ctx, const Layer *cell, uint16_t sec, void *data) {
  const char *t = sec == 0 ? (s_status[0] ? s_status : (s_cur.title[0] ? s_cur.title : "Einkaufsroute")) : s_cur.secs[sec - 1];
#if defined(PBL_ROUND)
  // Rund: mittig, sonst schneidet der Rand den Anfang ab
  GRect b = layer_get_bounds(cell);
  graphics_context_set_text_color(ctx, GColorBlack);
  graphics_draw_text(ctx, t, fonts_get_system_font(FONT_KEY_GOTHIC_14_BOLD), GRect(MARGIN_L, -2, b.size.w - 2 * MARGIN_L, b.size.h + 2),
                     GTextOverflowModeTrailingEllipsis, GTextAlignmentCenter, NULL);
#else
  menu_cell_basic_header_draw(ctx, cell, t);
#endif
}

static int text_width(void) {
  GRect b = layer_get_bounds(menu_layer_get_layer(s_menu));
  return b.size.w - MARGIN_L - BOX - 6 - MARGIN_R;
}
static int16_t cell_height(MenuLayer *m, MenuIndex *idx, void *ctx) {
  if (idx->section == 0) return TOP_H;
  Item *it = item_at(idx);
  if (!it) return 36;
  GSize sz = graphics_text_layout_get_content_size(it->name, s_font, GRect(0, 0, text_width(), 200),
                                                   GTextOverflowModeWordWrap, GTextAlignmentLeft);
  return sz.h > 30 ? 58 : 34;  // höchstens zwei Zeilen
}

static void draw_item(GContext *ctx, const Layer *cell, const Item *it) {
  GRect b = layer_get_bounds(cell);
  bool hl = menu_cell_layer_is_highlighted(cell);
  GColor bg = hl ? HL_BG : GColorWhite;
  GColor fg = hl ? GColorWhite : (it->done ? PBL_IF_COLOR_ELSE(GColorDarkGray, GColorBlack) : GColorBlack);

  // Kästchen, abgehakt = gefüllt mit Haken
  GRect box = GRect(MARGIN_L, (b.size.h - BOX) / 2, BOX, BOX);
  graphics_context_set_stroke_color(ctx, fg);
  graphics_context_set_fill_color(ctx, fg);
  if (it->done) {
    graphics_fill_rect(ctx, box, 3, GCornersAll);
    graphics_context_set_stroke_color(ctx, bg);
    // Haken aus zwei Linien, eine Zeile versetzt doppelt gezogen (wirkt kräftiger, geht auf allen Uhren)
    for (int d = 0; d < 2; d++) {
      graphics_draw_line(ctx, GPoint(box.origin.x + 3, box.origin.y + 6 + d), GPoint(box.origin.x + 6, box.origin.y + 9 + d));
      graphics_draw_line(ctx, GPoint(box.origin.x + 6, box.origin.y + 9 + d), GPoint(box.origin.x + 11, box.origin.y + 3 + d));
    }
  } else {
    graphics_draw_round_rect(ctx, box, 3);
  }

  int x = MARGIN_L + BOX + 6;
  GRect tr = GRect(x, 0, b.size.w - x - MARGIN_R, b.size.h);
  GSize sz = graphics_text_layout_get_content_size(it->name, s_font, tr, GTextOverflowModeTrailingEllipsis, GTextAlignmentLeft);
  tr.origin.y = (b.size.h - sz.h) / 2 - 4;  // Gothic hat oben etwas Luft
  tr.size.h = sz.h + 4;
  graphics_context_set_text_color(ctx, fg);
  graphics_draw_text(ctx, it->name, s_font, tr, GTextOverflowModeTrailingEllipsis, GTextAlignmentLeft, NULL);
}

// Schalter-Zeile „Erledigt (n)“ mit kleinem Dreieck: zu = zeigt nach rechts, offen = nach unten
static void draw_fold(GContext *ctx, const Layer *cell) {
  GRect b = layer_get_bounds(cell);
  GColor fg = menu_cell_layer_is_highlighted(cell) ? GColorWhite : GColorBlack;
  int x = MARGIN_L + 2, cy = b.size.h / 2;
  graphics_context_set_stroke_color(ctx, fg);
  for (int d = 0; d < 5; d++) {
    if (s_fold_open) graphics_draw_line(ctx, GPoint(x - 1 + d, cy - 2 + d), GPoint(x + 9 - d, cy - 2 + d));
    else graphics_draw_line(ctx, GPoint(x + 2 + d, cy - 5 + d), GPoint(x + 2 + d, cy + 5 - d));
  }
  int tx = MARGIN_L + BOX + 6;
  graphics_context_set_text_color(ctx, fg);
  graphics_draw_text(ctx, s_cur.secs[s_cur.fold], fonts_get_system_font(FONT_KEY_GOTHIC_18_BOLD),
                     GRect(tx, cy - 14, b.size.w - tx - MARGIN_R, 24), GTextOverflowModeTrailingEllipsis, GTextAlignmentLeft, NULL);
}

static void draw_row(GContext *ctx, const Layer *cell, MenuIndex *idx, void *data) {
  if (idx->section > 0) {
    Item *it = item_at(idx);
    if (it) draw_item(ctx, cell, it); else draw_fold(ctx, cell);
    return;
  }
  if (HAS_MIC && idx->row == 0) menu_cell_basic_draw(ctx, cell, s_txt->add, s_txt->dictate, NULL);
  else menu_cell_basic_draw(ctx, cell, s_cur.info[0] ? s_cur.info : s_txt->loading, s_cur.hint[0] ? s_cur.hint : NULL, NULL);
}

static void reload(void) {
  send_cmd(CMD_LOAD, NULL, false, NULL);
  vibes_short_pulse();
}

static void select_click(MenuLayer *m, MenuIndex *idx, void *ctx) {
  if (idx->section == 0) {
#if HAS_MIC
    if (idx->row == 0) { start_dictation(); return; }
#endif
    reload();
    return;
  }
  Item *it = item_at(idx);
  if (!it) {  // Schalter: „Erledigt“ auf- oder zuklappen
    s_fold_open = !s_fold_open;
    menu_layer_reload_data(s_menu);
    return;
  }
  it->done = !it->done;
  if (it->done) vibes_short_pulse();
  send_cmd(CMD_CHECK, it->id, it->done, NULL);
  layer_mark_dirty(menu_layer_get_layer(s_menu));
}
static void select_long_click(MenuLayer *m, MenuIndex *idx, void *ctx) { reload(); }

// ---------- Fenster und Start ----------
static void win_load(Window *w) {
  Layer *root = window_get_root_layer(w);
  s_menu = menu_layer_create(layer_get_bounds(root));
  menu_layer_set_callbacks(s_menu, NULL, (MenuLayerCallbacks) {
    .get_num_sections = num_sections,
    .get_num_rows = num_rows,
    .get_header_height = header_height,
    .draw_header = draw_header,
    .get_cell_height = cell_height,
    .draw_row = draw_row,
    .select_click = select_click,
    .select_long_click = select_long_click,
  });
#if defined(PBL_COLOR)
  menu_layer_set_highlight_colors(s_menu, HL_BG, GColorWhite);
#endif
  menu_layer_set_click_config_onto_window(s_menu, w);
  layer_add_child(root, menu_layer_get_layer(s_menu));
}
static void win_unload(Window *w) { menu_layer_destroy(s_menu); }

static void init(void) {
  s_font = fonts_get_system_font(FONT_KEY_GOTHIC_24_BOLD);
  if (persist_exists(PERSIST_LANG)) s_txt = persist_read_int(PERSIST_LANG) ? &TXT_EN : &TXT_DE;
  else if (strncmp(i18n_get_system_locale(), "de", 2) != 0) s_txt = &TXT_EN;
  strcpy(s_cur.title, "Einkaufsroute");
  strncpy(s_cur.info, s_txt->loading, INFO_LEN - 1);
  s_cur.fold = s_new.fold = -1;

  s_win = window_create();
  window_set_window_handlers(s_win, (WindowHandlers) { .load = win_load, .unload = win_unload });
  window_stack_push(s_win, true);

  app_message_register_inbox_received(inbox_received);
  app_message_register_outbox_sent(outbox_sent);
  app_message_register_outbox_failed(outbox_failed);
  app_message_open(512, 512);
}

static void deinit(void) {
#if HAS_MIC
  if (s_dict) dictation_session_destroy(s_dict);
#endif
  window_destroy(s_win);
  free(s_cur.items);
  free(s_new.items);
}

int main(void) {
  init();
  app_event_loop();
  deinit();
}
