/*
 * ============================================================
 *   PREMIUM BANK ACCOUNT MANAGEMENT SYSTEM
 *   Author: Terminal Banking Suite
 *   Language: C (GCC, cross-platform)
 *   UI: Glassmorphism-inspired ANSI terminal design
 * ============================================================
 */

/*
 * Feature-test macros must appear before any system header.
 * _DEFAULT_SOURCE enables usleep, termios, etc. on glibc.
 */
#ifndef _WIN32
    #define _DEFAULT_SOURCE
    #define _BSD_SOURCE
#endif

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <ctype.h>

#ifdef _WIN32
    #include <windows.h>
    #include <conio.h>
    #define SLEEP(ms) Sleep(ms)
    #define CLEAR "cls"
#else
    #include <termios.h>
    #include <unistd.h>
    /* ms_sleep: portable millisecond sleep via nanosleep */
    static void ms_sleep(int ms) {
        struct timespec ts;
        ts.tv_sec  = ms / 1000;
        ts.tv_nsec = (long)(ms % 1000) * 1000000L;
        nanosleep(&ts, NULL);
    }
    #define SLEEP(ms) ms_sleep(ms)
    #define CLEAR "clear"
#endif

/* ===================== ANSI COLOR CODES ===================== */
#define RESET       "\033[0m"
#define BOLD        "\033[1m"
#define DIM         "\033[2m"
#define ITALIC      "\033[3m"
#define UNDERLINE   "\033[4m"

/* Foreground */
#define FG_BLACK    "\033[30m"
#define FG_RED      "\033[31m"
#define FG_GREEN    "\033[32m"
#define FG_YELLOW   "\033[33m"
#define FG_BLUE     "\033[34m"
#define FG_MAGENTA  "\033[35m"
#define FG_CYAN     "\033[36m"
#define FG_WHITE    "\033[37m"
#define FG_BRIGHT_BLACK   "\033[90m"
#define FG_BRIGHT_RED     "\033[91m"
#define FG_BRIGHT_GREEN   "\033[92m"
#define FG_BRIGHT_YELLOW  "\033[93m"
#define FG_BRIGHT_BLUE    "\033[94m"
#define FG_BRIGHT_MAGENTA "\033[95m"
#define FG_BRIGHT_CYAN    "\033[96m"
#define FG_BRIGHT_WHITE   "\033[97m"

/* Background */
#define BG_BLACK    "\033[40m"
#define BG_BLUE     "\033[44m"
#define BG_CYAN     "\033[46m"
#define BG_WHITE    "\033[47m"
#define BG_BRIGHT_BLACK "\033[100m"
#define BG_BRIGHT_BLUE  "\033[104m"
#define BG_BRIGHT_CYAN  "\033[106m"

/* Cursor control */
#define HIDE_CURSOR "\033[?25l"
#define SHOW_CURSOR "\033[?25h"
#define CURSOR_UP   "\033[A"
#define CURSOR_DOWN "\033[B"

/* ===================== CONSTANTS ===================== */
#define ACCOUNTS_FILE     "accounts.dat"
#define TRANSACTIONS_FILE "transactions.dat"
#define MAX_NAME          64
#define MAX_PASSWORD      32
#define MAX_TRANSACTIONS  100
#define MAX_ATTEMPTS      3
#define PANEL_WIDTH       64
#define MENU_ITEMS        7

/* ===================== DATA STRUCTURES ===================== */
typedef struct {
    int    account_number;
    char   name[MAX_NAME];
    char   password[MAX_PASSWORD];
    double balance;
    int    active;
} Account;

typedef struct {
    int    account_number;
    char   type[16];      /* "DEPOSIT" or "WITHDRAW" */
    double amount;
    double balance_after;
    char   timestamp[32];
} Transaction;

/* ===================== PLATFORM: RAW INPUT ===================== */
#ifndef _WIN32
static struct termios orig_termios;

void enable_raw_mode(void) {
    struct termios raw;
    tcgetattr(STDIN_FILENO, &orig_termios);
    raw = orig_termios;
    raw.c_lflag &= ~(ICANON | ECHO);
    raw.c_cc[VMIN]  = 1;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSAFLUSH, &raw);
}

void disable_raw_mode(void) {
    tcsetattr(STDIN_FILENO, TCSAFLUSH, &orig_termios);
}

int getch(void) {
    int ch;
    enable_raw_mode();
    ch = getchar();
    disable_raw_mode();
    return ch;
}
#endif

/* ===================== UI UTILITIES ===================== */

void clear_screen(void) {
    system(CLEAR);
}

void move_cursor(int row, int col) {
    printf("\033[%d;%dH", row, col);
}

void print_centered(const char *text, int width) {
    (void)strlen(text);
    /* Strip ANSI codes for length calculation - approximate */
    int visible_len = 0;
    int in_escape = 0;
    for (int i = 0; text[i]; i++) {
        if (text[i] == '\033') { in_escape = 1; }
        else if (in_escape && text[i] == 'm') { in_escape = 0; }
        else if (!in_escape) { visible_len++; }
    }
    int padding = (width - visible_len) / 2;
    if (padding < 0) padding = 0;
    for (int i = 0; i < padding; i++) printf(" ");
    printf("%s", text);
}

/* Print a horizontal rule with box chars */
void print_rule(int width, const char *left, const char *mid, const char *right, const char *color) {
    printf("%s%s%s", color, left, RESET);
    for (int i = 0; i < width - 2; i++) printf("%s%s%s", color, mid, RESET);
    printf("%s%s%s\n", color, right, RESET);
}

/* Draw top border of a card panel */
void draw_panel_top(int width, const char *color) {
    print_rule(width, "╭", "─", "╮", color);
}

/* Draw bottom border */
void draw_panel_bottom(int width, const char *color) {
    print_rule(width, "╰", "─", "╯", color);
}

/* Draw separator line inside panel */
void draw_panel_separator(int width, const char *color) {
    print_rule(width, "├", "─", "┤", color);
}

/* Print a panel row with border */
void panel_row(const char *content, int width, const char *border_color) {
    printf("%s│%s", border_color, RESET);
    int content_width = width - 2;
    int visible_len = 0;
    int in_escape = 0;
    for (int i = 0; content[i]; i++) {
        if (content[i] == '\033') { in_escape = 1; }
        else if (in_escape && content[i] == 'm') { in_escape = 0; }
        else if (!in_escape) { visible_len++; }
    }
    int pad_right = content_width - visible_len;
    printf("%s", content);
    for (int i = 0; i < pad_right; i++) printf(" ");
    printf("%s│%s\n", border_color, RESET);
}

/* Print empty panel row */
void panel_empty(int width, const char *border_color) {
    printf("%s│%s", border_color, RESET);
    for (int i = 0; i < width - 2; i++) printf(" ");
    printf("%s│%s\n", border_color, RESET);
}

/* ===================== ANIMATION HELPERS ===================== */

void spinner_step(int step) {
    const char *frames[] = {"│", "/", "─", "\\"};
    printf("\r%s%s %s%s  ", FG_CYAN, BOLD, frames[step % 4], RESET);
    fflush(stdout);
}

void loading_animation(const char *message, int duration_ms) {
    printf("\n  %s%s%s  %s", FG_BRIGHT_CYAN, BOLD, message, RESET);
    fflush(stdout);
    int steps = duration_ms / 80;
    for (int i = 0; i < steps; i++) {
        spinner_step(i);
        SLEEP(80);
    }
    printf("\r  %s%s✓ Done%s                    \n", FG_BRIGHT_GREEN, BOLD, RESET);
}

void fade_in_line(const char *line, int delay_ms) {
    printf("%s", line);
    fflush(stdout);
    SLEEP(delay_ms);
}

/* ===================== FEEDBACK MESSAGES ===================== */

void msg_success(const char *text) {
    printf("\n  %s%s ✓  %s%s\n", BG_BRIGHT_BLACK, FG_BRIGHT_GREEN, text, RESET);
}

void msg_error(const char *text) {
    printf("\n  %s%s ✗  %s%s\n", BG_BRIGHT_BLACK, FG_BRIGHT_RED, text, RESET);
}

void msg_info(const char *text) {
    printf("\n  %s%s ℹ  %s%s\n", BG_BRIGHT_BLACK, FG_BRIGHT_CYAN, text, RESET);
}

void msg_warning(const char *text) {
    printf("\n  %s%s ⚠  %s%s\n", BG_BRIGHT_BLACK, FG_BRIGHT_YELLOW, text, RESET);
}

/* ===================== INPUT HELPERS ===================== */

/* Masked password input */
void read_password(char *buf, int maxlen) {
    int i = 0;
    int ch;
    memset(buf, 0, maxlen);
    while (i < maxlen - 1) {
        ch = getch();
        if (ch == '\n' || ch == '\r') break;
        if (ch == 127 || ch == 8) { /* backspace */
            if (i > 0) {
                i--;
                buf[i] = '\0';
                printf("\b \b");
                fflush(stdout);
            }
            continue;
        }
        if (ch < 32) continue; /* ignore control chars */
        buf[i++] = (char)ch;
        printf("%s*%s", FG_BRIGHT_CYAN, RESET);
        fflush(stdout);
    }
    buf[i] = '\0';
    printf("\n");
}

/* Safe string input - strips newline */
void read_string(char *buf, int maxlen) {
    if (fgets(buf, maxlen, stdin)) {
        buf[strcspn(buf, "\n\r")] = '\0';
    }
}

/* Read a positive double; returns -1 on invalid */
double read_double(void) {
    char buf[64];
    read_string(buf, sizeof(buf));
    if (strlen(buf) == 0) return -1;
    for (int i = 0; buf[i]; i++) {
        if (!isdigit(buf[i]) && buf[i] != '.') return -1;
    }
    double val = atof(buf);
    return val;
}

/* Arrow key navigation — returns 0=up, 1=down, 2=enter, 3=number(1-7) */
int read_nav_key(void) {
    int ch = getch();
    if (ch == '\n' || ch == '\r') return 2; /* enter */
    if (ch >= '1' && ch <= '9') return 100 + (ch - '0'); /* number shortcut */
    if (ch == 27) { /* escape sequence */
        int c2 = getch();
        if (c2 == '[') {
            int c3 = getch();
            if (c3 == 'A') return 0; /* up */
            if (c3 == 'B') return 1; /* down */
        }
    }
    return -1;
}

/* ===================== WELCOME SCREEN ===================== */

void draw_welcome(void) {
    clear_screen();
    printf(HIDE_CURSOR);

    /* Top decorative bar */
    printf("\n");
    printf("  %s%s", FG_BRIGHT_CYAN, BOLD);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("━");
    printf("%s\n", RESET);

    SLEEP(60);

    /* Logo */
    fade_in_line("", 0);
    printf("  %s%s", FG_BRIGHT_BLUE, BOLD);
    fade_in_line("     ██████╗  █████╗ ███╗   ██╗██╗  ██╗\n", 30);
    printf("  ");
    fade_in_line("     ██╔══██╗██╔══██╗████╗  ██║██║ ██╔╝\n", 30);
    printf("  ");
    fade_in_line("     ██████╔╝███████║██╔██╗ ██║█████╔╝ \n", 30);
    printf("  ");
    fade_in_line("     ██╔══██╗██╔══██║██║╚██╗██║██╔═██╗ \n", 30);
    printf("  ");
    fade_in_line("     ██████╔╝██║  ██║██║ ╚████║██║  ██╗\n", 30);
    printf("  ");
    fade_in_line("     ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝\n", 30);
    printf("%s", RESET);

    SLEEP(80);

    printf("\n");
    printf("  %s%s", FG_BRIGHT_CYAN, DIM);
    print_centered("P R E M I U M   B A N K I N G   S U I T E", PANEL_WIDTH - 2);
    printf("%s\n", RESET);

    SLEEP(60);

    printf("  %s%s", FG_BRIGHT_BLUE, BOLD);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("━");
    printf("%s\n\n", RESET);

    SLEEP(100);

    /* Tagline card */
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);

    char line[128];
    sprintf(line, "  %s%sSecure · Reliable · Elegant%s     ", FG_BRIGHT_CYAN, BOLD, RESET);
    panel_row(line, PANEL_WIDTH, FG_BRIGHT_BLUE);

    sprintf(line, "  %s%sYour money, managed with precision.%s  ", FG_WHITE, DIM, RESET);
    panel_row(line, PANEL_WIDTH, FG_BRIGHT_BLUE);

    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    SLEEP(200);

    /* Spinner loading */
    printf("\n  %s%sInitializing system...%s", FG_BRIGHT_CYAN, BOLD, RESET);
    fflush(stdout);
    SLEEP(100);

    const char *spin = "|/-\\";
    for (int i = 0; i < 20; i++) {
        printf("\r  %s%sInitializing system... %c%s  ", FG_BRIGHT_CYAN, BOLD, spin[i % 4], RESET);
        fflush(stdout);
        SLEEP(60);
    }
    printf("\r  %s%sSystem ready.           %s\n", FG_BRIGHT_GREEN, BOLD, RESET);
    SLEEP(300);

    printf(SHOW_CURSOR);
}

/* ===================== MAIN MENU ===================== */

const char *menu_labels[MENU_ITEMS] = {
    "  Create Account",
    "  Deposit Money",
    "  Withdraw Money",
    "  Check Balance",
    "  View Account Details",
    "  Delete Account",
    "  Exit"
};

void draw_menu(int selected) {
    clear_screen();

    /* Header */
    printf("\n  %s%s", FG_BRIGHT_BLUE, BOLD);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("─");
    printf("%s\n", RESET);

    char hdr[128];
    sprintf(hdr, "  %s%s⬡  BANK MANAGEMENT SYSTEM%s", FG_BRIGHT_CYAN, BOLD, RESET);
    printf("%s\n", hdr);

    printf("  %s%s", FG_BRIGHT_BLUE, DIM);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("─");
    printf("%s\n\n", RESET);

    /* Menu panel */
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);

    char title_row[128];
    sprintf(title_row, "  %s%s  MAIN MENU%s   %s↑↓ navigate   ↵ select%s", BOLD, FG_BRIGHT_CYAN, RESET, FG_BRIGHT_BLACK, RESET);
    panel_row(title_row, PANEL_WIDTH, FG_BRIGHT_BLUE);

    draw_panel_separator(PANEL_WIDTH, FG_BRIGHT_BLUE);
    panel_empty(PANEL_WIDTH, FG_BRIGHT_BLUE);

    for (int i = 0; i < MENU_ITEMS; i++) {
        char row[256];
        if (i == selected) {
            /* Highlighted row */
            sprintf(row, "  %s%s %d.%s%s%s%s",
                BG_BRIGHT_BLUE, FG_BRIGHT_WHITE,
                i + 1, " ", menu_labels[i], "   ",
                RESET);
        } else if (i == MENU_ITEMS - 1) {
            /* Exit item — dim red */
            sprintf(row, "  %s%s %d.%s%s%s",
                DIM, FG_RED,
                i + 1, " ", menu_labels[i],
                RESET);
        } else {
            sprintf(row, "  %s %d.%s%s%s%s",
                FG_BRIGHT_BLACK,
                i + 1, RESET, FG_WHITE, menu_labels[i],
                RESET);
        }
        panel_row(row, PANEL_WIDTH, FG_BRIGHT_BLUE);
    }

    panel_empty(PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    /* Footer */
    printf("\n  %s%sTIP: Use number keys (1–7) for instant selection.%s\n\n", FG_BRIGHT_BLACK, DIM, RESET);
}

int run_menu(void) {
    int selected = 0;
    while (1) {
        draw_menu(selected);
        int key = read_nav_key();
        if (key == 0) { /* up */
            selected = (selected - 1 + MENU_ITEMS) % MENU_ITEMS;
        } else if (key == 1) { /* down */
            selected = (selected + 1) % MENU_ITEMS;
        } else if (key == 2) { /* enter */
            return selected + 1;
        } else if (key >= 100 && key <= 100 + MENU_ITEMS) {
            return key - 100; /* number shortcut */
        }
    }
}

/* ===================== FILE OPERATIONS ===================== */

int get_next_account_number(void) {
    FILE *fp = fopen(ACCOUNTS_FILE, "rb");
    if (!fp) return 100001;
    Account acc;
    int max_num = 100000;
    while (fread(&acc, sizeof(Account), 1, fp) == 1) {
        if (acc.account_number > max_num)
            max_num = acc.account_number;
    }
    fclose(fp);
    return max_num + 1;
}

int count_accounts(void) {
    FILE *fp = fopen(ACCOUNTS_FILE, "rb");
    if (!fp) return 0;
    Account acc;
    int count = 0;
    while (fread(&acc, sizeof(Account), 1, fp) == 1)
        if (acc.active) count++;
    fclose(fp);
    return count;
}

int find_account(int acc_num, Account *out) {
    FILE *fp = fopen(ACCOUNTS_FILE, "rb");
    if (!fp) return 0;
    Account acc;
    while (fread(&acc, sizeof(Account), 1, fp) == 1) {
        if (acc.account_number == acc_num && acc.active) {
            *out = acc;
            fclose(fp);
            return 1;
        }
    }
    fclose(fp);
    return 0;
}

long find_account_offset(int acc_num) {
    FILE *fp = fopen(ACCOUNTS_FILE, "rb");
    if (!fp) return -1;
    Account acc;
    long offset = 0;
    while (fread(&acc, sizeof(Account), 1, fp) == 1) {
        if (acc.account_number == acc_num) {
            fclose(fp);
            return offset;
        }
        offset += sizeof(Account);
    }
    fclose(fp);
    return -1;
}

void save_account(Account *acc) {
    long offset = find_account_offset(acc->account_number);
    if (offset >= 0) {
        /* Update in place */
        FILE *fp = fopen(ACCOUNTS_FILE, "r+b");
        if (fp) {
            fseek(fp, offset, SEEK_SET);
            fwrite(acc, sizeof(Account), 1, fp);
            fclose(fp);
        }
    } else {
        /* Append new */
        FILE *fp = fopen(ACCOUNTS_FILE, "ab");
        if (fp) {
            fwrite(acc, sizeof(Account), 1, fp);
            fclose(fp);
        }
    }
}

void get_timestamp(char *buf, int maxlen) {
    time_t t = time(NULL);
    struct tm *tm_info = localtime(&t);
    strftime(buf, maxlen, "%Y-%m-%d %H:%M:%S", tm_info);
}

void log_transaction(int acc_num, const char *type, double amount, double balance_after) {
    FILE *fp = fopen(TRANSACTIONS_FILE, "ab");
    if (!fp) return;
    Transaction tx;
    tx.account_number = acc_num;
    strncpy(tx.type, type, sizeof(tx.type) - 1);
    tx.type[sizeof(tx.type) - 1] = '\0';
    tx.amount = amount;
    tx.balance_after = balance_after;
    get_timestamp(tx.timestamp, sizeof(tx.timestamp));
    fwrite(&tx, sizeof(Transaction), 1, fp);
    fclose(fp);
}

/* ===================== AUTH PROMPT ===================== */

int auth_prompt(int *acc_num_out, Account *acc_out) {
    char buf[32];

    /* Account number */
    printf("\n  %s%sAccount Number:%s ", FG_BRIGHT_CYAN, BOLD, RESET);
    read_string(buf, sizeof(buf));
    if (strlen(buf) == 0) return 0;
    for (int i = 0; buf[i]; i++) {
        if (!isdigit(buf[i])) {
            msg_error("Invalid account number.");
            SLEEP(800);
            return 0;
        }
    }
    int acc_num = atoi(buf);

    Account acc;
    if (!find_account(acc_num, &acc)) {
        msg_error("Account not found.");
        SLEEP(800);
        return 0;
    }

    /* Password */
    int attempts = 0;
    while (attempts < MAX_ATTEMPTS) {
        printf("  %s%sPassword:%s ", FG_BRIGHT_CYAN, BOLD, RESET);
        char pass[MAX_PASSWORD];
        read_password(pass, sizeof(pass));

        if (strcmp(pass, acc.password) == 0) {
            *acc_num_out = acc_num;
            *acc_out = acc;
            return 1;
        }
        attempts++;
        char errmsg[64];
        sprintf(errmsg, "Incorrect password. %d attempt(s) remaining.", MAX_ATTEMPTS - attempts);
        msg_warning(errmsg);
    }

    msg_error("Too many failed attempts. Access denied.");
    SLEEP(1200);
    return 0;
}

/* ===================== FEATURES ===================== */

/* 1. Create Account */
void feature_create_account(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_CYAN);
    char t[128];
    sprintf(t, "  %s%s  CREATE NEW ACCOUNT%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(t, PANEL_WIDTH, FG_BRIGHT_CYAN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_CYAN);
    printf("\n");

    Account acc;
    memset(&acc, 0, sizeof(acc));
    acc.account_number = get_next_account_number();
    acc.active = 1;
    acc.balance = 0.0;

    /* Name */
    printf("  %s%sAccount Holder Name:%s ", FG_BRIGHT_CYAN, BOLD, RESET);
    read_string(acc.name, sizeof(acc.name));
    if (strlen(acc.name) < 2) {
        msg_error("Name must be at least 2 characters.");
        SLEEP(800); return;
    }

    /* Password */
    printf("  %s%sSet Password:%s ", FG_BRIGHT_CYAN, BOLD, RESET);
    read_password(acc.password, sizeof(acc.password));
    if (strlen(acc.password) < 4) {
        msg_error("Password must be at least 4 characters.");
        SLEEP(800); return;
    }

    /* Confirm password */
    char confirm[MAX_PASSWORD];
    printf("  %s%sConfirm Password:%s ", FG_BRIGHT_CYAN, BOLD, RESET);
    read_password(confirm, sizeof(confirm));
    if (strcmp(acc.password, confirm) != 0) {
        msg_error("Passwords do not match.");
        SLEEP(800); return;
    }

    /* Initial deposit */
    printf("  %s%sInitial Deposit (0 for none):%s $", FG_BRIGHT_CYAN, BOLD, RESET);
    double initial = read_double();
    if (initial < 0) { msg_error("Invalid amount."); SLEEP(800); return; }
    acc.balance = initial;

    loading_animation("Creating your account", 800);

    save_account(&acc);
    if (initial > 0)
        log_transaction(acc.account_number, "DEPOSIT", initial, acc.balance);

    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_GREEN);
    char r1[128], r2[128], r3[128], r4[128];
    sprintf(r1, "  %s%sAccount created successfully!%s", BOLD, FG_BRIGHT_GREEN, RESET);
    sprintf(r2, "  %sAccount Number: %s%s%d%s", FG_WHITE, BOLD, FG_BRIGHT_YELLOW, acc.account_number, RESET);
    sprintf(r3, "  %sName:           %s%s%s", FG_WHITE, FG_BRIGHT_WHITE, acc.name, RESET);
    sprintf(r4, "  %sBalance:        %s%s$%.2f%s", FG_WHITE, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    panel_row(r1, PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_empty(PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_row(r2, PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_row(r3, PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_row(r4, PANEL_WIDTH, FG_BRIGHT_GREEN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_GREEN);

    printf("\n  %s%s⬡ Please keep your account number safe.%s\n\n", FG_BRIGHT_BLACK, DIM, RESET);
    printf("  Press any key to continue...");
    getch();
}

/* 2. Deposit Money */
void feature_deposit(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_CYAN);
    char t[128];
    sprintf(t, "  %s%s  DEPOSIT MONEY%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(t, PANEL_WIDTH, FG_BRIGHT_CYAN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_CYAN);
    printf("\n");

    int acc_num; Account acc;
    if (!auth_prompt(&acc_num, &acc)) return;

    printf("  %s%sDeposit Amount:%s $", FG_BRIGHT_CYAN, BOLD, RESET);
    double amount = read_double();
    if (amount <= 0) {
        msg_error("Amount must be greater than zero.");
        SLEEP(800); return;
    }

    loading_animation("Processing deposit", 600);

    acc.balance += amount;
    save_account(&acc);
    log_transaction(acc_num, "DEPOSIT", amount, acc.balance);

    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_GREEN);
    char r1[128], r2[128];
    sprintf(r1, "  %s%sDeposit successful!%s  +$%.2f", BOLD, FG_BRIGHT_GREEN, RESET, amount);
    sprintf(r2, "  %sNew Balance: %s%s$%.2f%s", FG_WHITE, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    panel_row(r1, PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_row(r2, PANEL_WIDTH, FG_BRIGHT_GREEN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_GREEN);

    printf("\n  Press any key to continue...");
    getch();
}

/* 3. Withdraw Money */
void feature_withdraw(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_CYAN);
    char t[128];
    sprintf(t, "  %s%s  WITHDRAW MONEY%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(t, PANEL_WIDTH, FG_BRIGHT_CYAN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_CYAN);
    printf("\n");

    int acc_num; Account acc;
    if (!auth_prompt(&acc_num, &acc)) return;

    printf("  %s%sCurrent Balance:%s %s%s$%.2f%s\n",
        FG_WHITE, DIM, RESET, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    printf("  %s%sWithdraw Amount:%s $", FG_BRIGHT_CYAN, BOLD, RESET);
    double amount = read_double();
    if (amount <= 0) {
        msg_error("Amount must be greater than zero.");
        SLEEP(800); return;
    }
    if (amount > acc.balance) {
        msg_error("Insufficient funds. Over-withdrawal not permitted.");
        SLEEP(800); return;
    }

    loading_animation("Processing withdrawal", 600);

    acc.balance -= amount;
    save_account(&acc);
    log_transaction(acc_num, "WITHDRAW", amount, acc.balance);

    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_GREEN);
    char r1[128], r2[128];
    sprintf(r1, "  %s%sWithdrawal successful!%s  -$%.2f", BOLD, FG_BRIGHT_GREEN, RESET, amount);
    sprintf(r2, "  %sNew Balance: %s%s$%.2f%s", FG_WHITE, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    panel_row(r1, PANEL_WIDTH, FG_BRIGHT_GREEN);
    panel_row(r2, PANEL_WIDTH, FG_BRIGHT_GREEN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_GREEN);

    printf("\n  Press any key to continue...");
    getch();
}

/* 4. Check Balance */
void feature_check_balance(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_CYAN);
    char t[128];
    sprintf(t, "  %s%s  ACCOUNT BALANCE%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(t, PANEL_WIDTH, FG_BRIGHT_CYAN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_CYAN);
    printf("\n");

    int acc_num; Account acc;
    if (!auth_prompt(&acc_num, &acc)) return;

    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);
    char r1[128], r2[128];
    sprintf(r1, "  %s%sAccount #%d  —  %s%s", BOLD, FG_BRIGHT_WHITE, acc.account_number, acc.name, RESET);
    sprintf(r2, "  %s%sCurrent Balance: %s%s$%.2f%s", DIM, FG_WHITE, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    panel_row(r1, PANEL_WIDTH, FG_BRIGHT_BLUE);
    panel_empty(PANEL_WIDTH, FG_BRIGHT_BLUE);
    panel_row(r2, PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    printf("\n  Press any key to continue...");
    getch();
}

/* 5. View Account Details + Transaction History */
void feature_view_details(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_CYAN);
    char t[128];
    sprintf(t, "  %s%s  ACCOUNT DETAILS%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(t, PANEL_WIDTH, FG_BRIGHT_CYAN);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_CYAN);
    printf("\n");

    int acc_num; Account acc;
    if (!auth_prompt(&acc_num, &acc)) return;

    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);
    char r[128];
    sprintf(r, "  %s%s  ACCOUNT INFORMATION%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_separator(PANEL_WIDTH, FG_BRIGHT_BLUE);

    sprintf(r, "  %sAccount No : %s%s%d%s", FG_WHITE, BOLD, FG_BRIGHT_YELLOW, acc.account_number, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    sprintf(r, "  %sHolder     : %s%s%s", FG_WHITE, FG_BRIGHT_WHITE, acc.name, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    sprintf(r, "  %sBalance    : %s%s$%.2f%s", FG_WHITE, BOLD, FG_BRIGHT_GREEN, acc.balance, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    sprintf(r, "  %sStatus     : %s%sACTIVE%s", FG_WHITE, BOLD, FG_BRIGHT_GREEN, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    /* Transaction history */
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);
    sprintf(r, "  %s%s  TRANSACTION HISTORY%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_separator(PANEL_WIDTH, FG_BRIGHT_BLUE);

    FILE *fp = fopen(TRANSACTIONS_FILE, "rb");
    Transaction tx;
    int found = 0;
    if (fp) {
        while (fread(&tx, sizeof(Transaction), 1, fp) == 1) {
            if (tx.account_number == acc_num) {
                char row[256];
                const char *color = (strcmp(tx.type, "DEPOSIT") == 0) ? FG_BRIGHT_GREEN : FG_BRIGHT_RED;
                const char *sign  = (strcmp(tx.type, "DEPOSIT") == 0) ? "+" : "-";
                sprintf(row, "  %s%s %s%-9s%s %s$%8.2f%s  %s%s",
                    DIM, FG_WHITE, color, tx.type, RESET,
                    color, tx.amount, RESET,
                    FG_BRIGHT_BLACK, tx.timestamp);
                panel_row(row, PANEL_WIDTH, FG_BRIGHT_BLUE);

                /* Suppress unused variable warning */
                (void)sign;
                found++;
                if (found >= MAX_TRANSACTIONS) break;
            }
        }
        fclose(fp);
    }

    if (!found) {
        sprintf(r, "  %s%sNo transactions yet.%s", DIM, FG_BRIGHT_BLACK, RESET);
        panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    }

    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    printf("\n  Press any key to continue...");
    getch();
}

/* 6. Delete Account */
void feature_delete_account(void) {
    clear_screen();
    printf("\n");
    draw_panel_top(PANEL_WIDTH, FG_RED);
    char t[128];
    sprintf(t, "  %s%s  DELETE ACCOUNT%s", BOLD, FG_RED, RESET);
    panel_row(t, PANEL_WIDTH, FG_RED);
    draw_panel_bottom(PANEL_WIDTH, FG_RED);
    printf("\n");

    msg_warning("This action is permanent and cannot be undone.");
    printf("\n");

    int acc_num; Account acc;
    if (!auth_prompt(&acc_num, &acc)) return;

    printf("\n  %s%sType 'DELETE' to confirm:%s ", FG_RED, BOLD, RESET);
    char confirm[16];
    read_string(confirm, sizeof(confirm));
    if (strcmp(confirm, "DELETE") != 0) {
        msg_info("Deletion cancelled.");
        SLEEP(800); return;
    }

    loading_animation("Deleting account", 600);

    acc.active = 0;
    save_account(&acc);

    msg_success("Account has been permanently deleted.");
    SLEEP(1200);
}

/* ===================== EXIT SCREEN ===================== */
void draw_exit(void) {
    clear_screen();
    printf(HIDE_CURSOR);
    printf("\n\n");
    printf("  %s%s", FG_BRIGHT_CYAN, BOLD);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("─");
    printf("%s\n", RESET);

    draw_panel_top(PANEL_WIDTH, FG_BRIGHT_BLUE);
    char r[128];
    sprintf(r, "  %s%s  Thank you for banking with us!%s", BOLD, FG_BRIGHT_CYAN, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    sprintf(r, "  %s%s  Your finances are in safe hands.%s", DIM, FG_WHITE, RESET);
    panel_row(r, PANEL_WIDTH, FG_BRIGHT_BLUE);
    draw_panel_bottom(PANEL_WIDTH, FG_BRIGHT_BLUE);

    printf("\n  %s%s", FG_BRIGHT_CYAN, BOLD);
    for (int i = 0; i < PANEL_WIDTH; i++) printf("─");
    printf("%s\n\n", RESET);
    printf(SHOW_CURSOR);
    SLEEP(300);
}

/* ===================== MAIN ===================== */
int main(void) {
    draw_welcome();

    while (1) {
        int choice = run_menu();

        switch (choice) {
            case 1: feature_create_account(); break;
            case 2: feature_deposit();        break;
            case 3: feature_withdraw();       break;
            case 4: feature_check_balance();  break;
            case 5: feature_view_details();   break;
            case 6: feature_delete_account(); break;
            case 7:
                draw_exit();
                return 0;
            default:
                break;
        }
    }

    return 0;
}
