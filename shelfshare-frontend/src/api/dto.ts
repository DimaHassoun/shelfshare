export type PageDto<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export type ShelfSummaryDto = { id: string; name: string; ownerId: string; bookCount: number };

/** Response of POST and PUT /api/shelves (ShelfResponse). Plain strings: the server knows no brands. */
export type ShelfDto = { id: string; name: string; ownerId: string };

/** Request body of POST and PUT /api/shelves. Only client-editable fields. */
export type ShelfRequestDto = { name: string };

export type BookStatusDto = "DISPLAY" | "FOR_SALE" | "GIVEAWAY";
export type BookConditionDto = "LIKE_NEW" | "VERY_GOOD" | "GOOD" | "WELL_LOVED";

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
