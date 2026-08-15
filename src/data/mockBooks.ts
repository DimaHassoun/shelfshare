/**Created By Dima H App BookShelf*/

import type { Book } from "../types/book";
import type {  BookIdBrand, UserIdBrand } from "../types/brand";

const secondaryPhotos = [
  "https://plus.unsplash.com/premium_photo-1769078124796-e27051eae1e4?q=80&w=685&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1526243741027-444d633d7365?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=900&q=80",
];

export const mockBooks: Book[] = [
  { id: "b1" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "The Midnight Library", author: "Matt Haig", genre: "Literary fiction", description: "A tender, thought-provoking book that deserves another nightstand.", condition: "Very good · a few dog-eared pages", status: "sale", price: "$8", createdAt: "2 days ago", photo: secondaryPhotos[0] },
  { id: "b2" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "Sea Changes", author: "Gina Chung", genre: "Short stories", description: "A vivid collection — read once, kept with care.", condition: "Good · lightly worn spine", status: "free", createdAt: "6 days ago", photo: secondaryPhotos[2] },
  { id: "b3" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "Letters from Rain", author: "Samantha Harvey", genre: "Contemporary", description: "For someone who likes quiet, beautifully built sentences.", condition: "Like new", status: "sale", price: "$6", createdAt: "1 week ago", photo: secondaryPhotos[4] },
  { id: "b4" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "A House in the Sky", author: "Amanda Lindhout", genre: "Memoir", description: "A compelling memoir with a little pencil underlining inside.", condition: "Good", status: "free", createdAt: "10 days ago", photo: secondaryPhotos[1] },
  { id: "b5" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "The Book of Goose", author: "Yiyun Li", genre: "Literary fiction", description: "A strange, absorbing historical novel.", condition: "Very good", status: "sale", price: "$7", createdAt: "12 days ago", photo: secondaryPhotos[1] },
  { id: "b6" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "The Salt Path", author: "Raynor Winn", genre: "Travel memoir", description: "A loved copy looking for its next reader.", condition: "Good", status: "free", createdAt: "2 weeks ago", photo: secondaryPhotos[3] },
  { id: "b7" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "Tomorrow, and Tomorrow, and Tomorrow", author: "Gabrielle Zevin", genre: "Contemporary fiction", description: "A warm, clever story about creativity and friendship.", condition: "Very good", status: "sale", price: "$9", createdAt: "3 days ago", photo: secondaryPhotos[0] },
  { id: "b8" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "Piranesi", author: "Susanna Clarke", genre: "Fantasy", description: "A quietly magical book that feels like a secret room.", condition: "Like new", status: "free", createdAt: "4 days ago", photo: secondaryPhotos[2] },
  { id: "b9" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "The Invisible Life of Addie LaRue", author: "V.E. Schwab", genre: "Fantasy", description: "A beautiful, unforgettable read for someone wanting a little wonder.", condition: "Good", status: "sale", price: "$5", createdAt: "5 days ago", photo: secondaryPhotos[4] },
  { id: "b10" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "The Thursday Murder Club", author: "Richard Osman", genre: "Mystery", description: "A smart, funny crime novel with great pacing.", condition: "Very good", status: "free", createdAt: "8 days ago", photo: secondaryPhotos[1] },
  { id: "b11" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "Small Things Like These", author: "Claire Keegan", genre: "Historical fiction", description: "Short, beautiful, and memorable.", condition: "Like new", status: "sale", price: "$6", createdAt: "9 days ago", photo: secondaryPhotos[3] },
  { id: "b12" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "The Housekeeper and the Professor", author: "Yoko Ogawa", genre: "Literary fiction", description: "A gentle story with a mathematical heart.", condition: "Good", status: "free", createdAt: "11 days ago", photo: secondaryPhotos[0] },
  { id: "b13" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "The Night Circus", author: "Erin Morgenstern", genre: "Fantasy", description: "A dreamy, atmospheric novel perfect for a rainy evening.", condition: "Very good", status: "sale", price: "$10", createdAt: "1 day ago", photo: secondaryPhotos[2] },
  { id: "b14" as BookIdBrand, ownerId: "3" as UserIdBrand, title: "Remarkably Bright Creatures", author: "Shelby Van Pelt", genre: "Contemporary fiction", description: "A thoughtful and warm story about second chances.", condition: "Like new", status: "free", createdAt: "4 days ago", photo: secondaryPhotos[4] },
  { id: "b15" as BookIdBrand, ownerId: "1" as UserIdBrand, title: "Atomic Habits", author: "James Clear", genre: "Self help", description: "A practical, life-changing read with plenty of notes in the margins.", condition: "Good", status: "sale", price: "$7", createdAt: "6 days ago", photo: secondaryPhotos[1] },
];