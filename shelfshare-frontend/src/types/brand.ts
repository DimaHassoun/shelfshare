export type Brand<T, B> = T & { _brand: B };

export type BookIdBrand = Brand<string, "BookId">;
export type UserIdBrand = Brand<string, "UserId">;
export type ShelfIdBrand = Brand<string, "ShelfId">;
export type LocationIdBrand = Brand<string, "LocationId">;