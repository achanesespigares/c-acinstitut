#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct word {
    const char *text;
    int count;
};

int by_text(const void *key, const void *element) {
    return strcmp((const char *) key, ((const struct word *) element)->text);
}

int main(void) {
    struct word list[] = {{"sky", 1}, {"the", 3}, {"sea", 1}, {"sun", 1}, {"and", 2}};
    struct word *p = bsearch("sea", list, 5, sizeof(struct word), by_text);
    if (p != NULL)
        printf("%s %d, at position %td\n", p->text, p->count, p - list);
    printf("%s\n", bsearch("star", list, 5, sizeof(struct word), by_text) == NULL ? "star not found" : "star found");
    return 0;
}
