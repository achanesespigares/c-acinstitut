#include <stdio.h>
#include <string.h>

#define LARGA 64

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

size_t cuantas(const char *s) {
    char pal[LARGA];
    size_t i = 0, n = 0;
    while (palabra((const unsigned char *) s, strlen(s), &i, pal) > 0)
        n++;
    return n;
}

const char *primera(const char *s) {
    static char pal[LARGA];
    size_t i = 0;
    palabra((const unsigned char *) s, strlen(s), &i, pal);
    return pal;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(cuantas("En un lugar de la Mancha") == 6);
    COMPRUEBA(cuantas("") == 0);
    COMPRUEBA(cuantas("¿¡—!?") == 0);
    COMPRUEBA(strcmp(primera("¡ÉL!"), "él") == 0);
    COMPRUEBA(strcmp(primera("SEÑOR"), "señor") == 0);
    COMPRUEBA(strcmp(primera("PINGÜINO"), "pingüino") == 0);
    COMPRUEBA(cuantas("bien-hecho") == 2);
    COMPRUEBA(cuantas("año 1605") == 1);
    COMPRUEBA(cuantas("3×4") == 0);
    char larga[71];
    memset(larga, 'a', 70);
    larga[70] = '\0';
    COMPRUEBA(cuantas(larga) == 1);
    COMPRUEBA(strlen(primera(larga)) == 63);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
