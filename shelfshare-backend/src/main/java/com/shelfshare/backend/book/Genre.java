package com.shelfshare.backend.book;

public enum Genre {
    /*
 * Closed set of genres. The names are stored as strings in book_genres.genre,
 * so renaming or removing a constant needs a migration. Order does not matter
 * (EnumType.STRING), but keep it the same as the frontend list.
 */
    FICTION,
    NON_FICTION,
    MYSTERY,
    SCIENCE_FICTION,
    FANTASY,
    BIOGRAPHY,
    HISTORY,
    SELF_HELP,
    ROMANCE,
    THRILLER,
    PSYCHOLOGICAL_THRILLER,
    HORROR,
    YOUNG_ADULT,
    CHILDRENS,
    POETRY,
    GRAPHIC_NOVEL,
    CLASSIC,
    ADVENTURE,
    SCIENCE,
    PHILOSOPHY,
    RELIGION,
    TRAVEL,
    COOKING,
    ART,
    MUSIC,
    HEALTH,
    BUSINESS,
    EDUCATION,
    POLITICS,
    SPORTS,
    TECHNOLOGY
}
