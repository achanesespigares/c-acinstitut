#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int alphabetical(const void *a, const void *b) {
    return strcmp(*(const char *const *) a, *(const char *const *) b);
}

int main(void) {
    const char *words[] = {"sun", "sea", "the", "sky", "and"};
    qsort(words, 5, sizeof(words[0]), alphabetical);
    for (int i = 0; i < 5; i++)
        printf("%s ", words[i]);
    printf("\n");
    return 0;
}
