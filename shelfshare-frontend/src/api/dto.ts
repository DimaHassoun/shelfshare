export type PageDto<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export const BOOKS_PAGE_SIZE = 24;
/** Mirrors PageRules.MAX_OFFSET on the server (page * size <= 10,000). */
export const MAX_BOOKS_OFFSET = 10_000;

export type ShelfSummaryDto = { id: string; name: string; ownerId: string; bookCount: number };

/** Response of POST and PUT /api/shelves (ShelfResponse). Plain strings: the server knows no brands. */
export type ShelfDto = { id: string; name: string; ownerId: string; ownerUsername: string };

/** Request body of POST and PUT /api/shelves. Only client-editable fields. */
export type ShelfRequestDto = { name: string };

export type BookStatusDto = "DISPLAY" | "FOR_SALE" | "GIVEAWAY";
export type BookConditionDto = "LIKE_NEW" | "VERY_GOOD" | "GOOD" | "WELL_LOVED";
export type BookSortDto = "TITLE" | "AUTHOR" | "ADDED";
export type SortDirectionDto = "ASC" | "DESC";
export type GenreDto =
  | "FICTION" | "NON_FICTION" | "MYSTERY" | "SCIENCE_FICTION" | "FANTASY"
  | "BIOGRAPHY" | "HISTORY" | "SELF_HELP" | "ROMANCE" | "THRILLER"
  | "PSYCHOLOGICAL_THRILLER" | "HORROR" | "YOUNG_ADULT" | "CHILDRENS"
  | "POETRY" | "GRAPHIC_NOVEL" | "CLASSIC" | "ADVENTURE" | "SCIENCE"
  | "PHILOSOPHY" | "RELIGION" | "TRAVEL" | "COOKING" | "ART" | "MUSIC"
  | "HEALTH" | "BUSINESS" | "EDUCATION" | "POLITICS" | "SPORTS" | "TECHNOLOGY";

/** Shared query options for paged and filtered book-list endpoints. */
export type BookListQuery = {
  /** 0-based page number. */
  page: number;
  /** Page size from 1 through 50 (the server cap). */
  size: number;
  /** Field used to sort the book list. */
  sort: BookSortDto;
  /** Sort direction. */
  direction: SortDirectionDto;
  status?: BookStatusDto;
  genre?: GenreDto;
  /** Optional title/author search text; the server accepts 2 to 50 characters. */
  q?: string;
};

export type HandoffMethodDto = "NO_PREFERENCE" | "MEET_NEARBY" | "PICKUP_FROM_MY_LIBRARY" | "MESSAGE_ME_FIRST";

export type AccountStatusDto = "ACTIVE" | "PENDING_DELETION";

/** Response of GET /api/users/me and POST /api/auth/login (MyUserResponse). */
export type MyUserDto = {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  bio: string | null;
  openLibrary: boolean;
  preferredHandoff: HandoffMethodDto;
  instagramHandle: string | null;
  sharesInstagram: boolean;
  /** Id of the location shown publicly (city only), or null. Owner view only. */
  featuredAddressId: string | null;
  accountStatus: AccountStatusDto;
  /** ISO instant, or null while the account is ACTIVE. */
  deletionRequestedAt: string | null;
};

/** Request body of POST /api/users/me/deletion-request. */
export type DeleteAccountRequestDto = { password: string };

/** Request body of POST /api/auth/login. */
export type LoginRequestDto = { email: string; password: string };

/** Request body of POST /api/auth/signup. */
export type SignupRequestDto = {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

/** Response of POST /api/auth/signup (SignupResponse). */
export type SignupResponseDto = { username: string; firstName: string; lastName: string; openLibrary: boolean };

/** request of PUT "/me/profile/firstlastname" */
export type UpdateFullNameDto = {
  firstName: string;
  lastName: string;
}

/** Privacy Update request*/
export type PrivacyUpdateDto = {
  openLibrary: boolean;
  sharesInstagram: boolean;
  preferredHandoff: HandoffMethodDto;
  instagramHandle?: string;
}

/** Book req/res**/
export type BookRequestDto = {
  title: string;
  author: string;
  description: string;
  genres: GenreDto[];
  condition: BookConditionDto;
  status: BookStatusDto;
  price: number | null;
};

export type BookResponseDto = {
  id: string;
  ownerUsername: string;
  title: string;
  author: string;
  description: string;
  genres: GenreDto[];
  condition: BookConditionDto;
  status: BookStatusDto;
  price: number | null;
  createdAt: string;
};

/** Response of GET /api/users/{username} (PublicUserResponse). A field that is not shared is ABSENT. */
export type PublicUserDto = {
  username: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  openLibrary: boolean;
  preferredHandoff?: HandoffMethodDto;
  cityNameEn?: string;
  cityNameHe?: string;
  street?: string;
  houseNum?: string;
  apartmentNum?: string;
  instagramHandle?: string;
};

/** Sort keys of GET /api/users (UserSort on the server). */
export type UserSortDto = "USERNAME" | "NAME" | "FREE_BOOKS";
export const DISCOVER_PAGE_SIZE = 12;

/** One item of GET /api/users (UserCardResponse). A missing value is ABSENT. */
export type UserCardDto = {
  username: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  cityNameEn?: string;
  cityNameHe?: string;
  freeBookCount: number;
};

/** One item of GET /api/cities. The code is the identity: English names are not unique. */
export type CityDto = { code: number; nameEn: string; nameHe: string };

/** Response of GET/POST /api/locations (LocationResponse). Owner view: the only place the street appears. */
export type LocationDto = {
  id: string;
  ownerId: string;
  city: CityDto;
  street: string | null;
  houseNum: string | null;
  apartmentNum: string | null;
};

/** Request body of POST /api/locations. Blank optional fields are left out. */
export type LocationRequestDto = {
  cityCode: number;
  street?: string;
  houseNum?: string;
  apartmentNum?: string;
};

export const DISCOVER_BOOKS_PAGE_SIZE = 12;

/** Request body of PUT /api/users/me/password. */
export type ChangePasswordRequestDto = { currentPassword: string; newPassword: string };

/** Request body of POST /api/auth/forgot-password. */
export type ForgotPasswordRequestDto = { email: string };

/** Request body of POST /api/auth/reset-password. */
export type ResetPasswordRequestDto = { token: string; newPassword: string };

/** Response of GET /api/config. */
export type AppConfigDto = { demoMode: boolean; deletionGraceHours: number };

/** Response of POST /api/demo/accounts. Returned once. */
export type DemoCredentialsDto = { email: string; password: string };