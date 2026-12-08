/**Created By Dima H App BookShelf*/
import type { UserIdBrand, LocationIdBrand } from '../types/brand';
import type { User } from '../types/users';

export const mockUsers: User[] = [
  {
    id: '1' as UserIdBrand,
    Fname: 'John',
    Lname: 'Doe',
    username: 'johndoe',
    mail: 'john.doe@example.com',
   
    image: "/AvatarUser1.png",
    bio: "Hi, I'm John Doe, an avid reader and book collector. I love sharing my favorite reads with fellow book enthusiasts.",
    sharesEmail: true,
    PreferredHandOff: "Meet in person",
    isOpenLibrary: true,
    publicLocationId: "johndoeShelf" as LocationIdBrand,
    sharesInstagram: true,
    instagramHandle: "john.doe.reads",
  },
  {
    id: '2' as UserIdBrand,
    Fname: 'Sarah',
    Lname: 'Smith',
    username: 'sarahsmith',
    mail: 'sarah.smith@example.com',
   
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=85",
    bio: "Hello! I'm Sarah, a passionate reader and book lover. I enjoy discovering new titles and sharing recommendations with others.",
    sharesEmail: true,
    PreferredHandOff: "Meet in person",
    isOpenLibrary: true,
    publicLocationId: "sarahsmithShelf" as LocationIdBrand,
    sharesInstagram: false,
  },
  {
    id: '3' as UserIdBrand,
    Fname: 'Michael',
    Lname: 'Johnson',
    username: 'mjohnson',
    mail: 'michael.johnson@example.com',
  
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=85",
    bio: "Hi, I'm Michael Johnson, a dedicated reader with a passion for fiction. I'm always looking for my next great read!",
    sharesEmail: true,
    PreferredHandOff: "Meet in person",
    isOpenLibrary: true,
    publicLocationId: "mjohnsonShelf" as LocationIdBrand,
    sharesInstagram: true,
    instagramHandle: "mike.reads",
  },
  {
    id: '4' as UserIdBrand,
    Fname: 'Emily',
    Lname: 'Brown',
    username: 'emilybrown',
    mail: 'emily.brown@example.com',
   
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: '5' as UserIdBrand,
    Fname: 'David',
    Lname: 'Wilson',
    username: 'dwilson',
    mail: 'david.wilson@example.com',
   
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: '6' as UserIdBrand,
    Fname: 'Jessica',
    Lname: 'Martinez',
    username: 'jmartinez',
    mail: 'jessica.martinez@example.com',
   
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: '7' as UserIdBrand,
    Fname: 'Robert',
    Lname: 'Garcia',
    username: 'rgarcia',
    mail: 'robert.garcia@example.com',
   
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=85",
  },
  {
    id: '8' as UserIdBrand,
    Fname: 'Amanda',
    Lname: 'Taylor',
    username: 'ataylor',
    mail: 'amanda.taylor@example.com',
  
    image: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=400&q=85",
  },
];
