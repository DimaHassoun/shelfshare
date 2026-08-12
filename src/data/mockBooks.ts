import type {Book} from "../types/book"


const secondaryPhotos = [
  "https://plus.unsplash.com/premium_photo-1769078124796-e27051eae1e4?q=80&w=685&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1526243741027-444d633d7365?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=900&q=80",
];

export const mockBooks: Book[] = [
  { id: "b1", ownerId: "me", title: "The Midnight Library", author: "Matt Haig", genre: "Literary fiction", description: "A tender, thought-provoking book that deserves another nightstand.", condition: "Very good · a few dog-eared pages", status: "sale", price: "$8", shelfId: "shelf-1", createdAt: "2 days ago", photo:secondaryPhotos[0]},
  { id: "b2", ownerId: "me", title: "Sea Changes", author: "Gina Chung", genre: "Short stories", description: "A vivid collection — read once, kept with care.", condition: "Good · lightly worn spine", status: "free", shelfId: "shelf-1", createdAt: "6 days ago", photo: secondaryPhotos[2]},
  { id: "b3", ownerId: "me", title: "Letters from Rain", author: "Samantha Harvey", genre: "Contemporary", description: "For someone who likes quiet, beautifully built sentences.", condition: "Like new", status: "sale", price: "$6", shelfId: "shelf-2", createdAt: "1 week ago", photo: secondaryPhotos[4]},
  { id: "b4", ownerId: "me", title: "A House in the Sky", author: "Amanda Lindhout", genre: "Memoir", description: "A compelling memoir with a little pencil underlining inside.", condition: "Good", status: "free", shelfId: "shelf-2", createdAt: "10 days ago", photo: secondaryPhotos[1] },
  { id: "b5", ownerId: "me", title: "The Book of Goose", author: "Yiyun Li", genre: "Literary fiction", description: "A strange, absorbing historical novel.", condition: "Very good", status: "sale", price: "$7", shelfId: "shelf-3", createdAt: "12 days ago", photo: secondaryPhotos[1]},
  { id: "b6", ownerId: "me", title: "The Salt Path", author: "Raynor Winn", genre: "Travel memoir", description: "A loved copy looking for its next reader.", condition: "Good", status: "free", shelfId: "shelf-3", createdAt: "2 weeks ago", photo: secondaryPhotos[3]},
];