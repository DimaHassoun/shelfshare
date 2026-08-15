/**Created By Dima H App BookShelf*/
import type { UserIdBrand } from '../types/brand';
import type { user } from '../types/users';

export const mockUsers: user[] = [
  {
    id: '1' as UserIdBrand,
    Fname: 'John',
    Lname: 'Doe',
    username: 'johndoe',
    mail: 'john.doe@example.com',
    passward: 'Secure@123', // Password1 format
    image: "https://images3.penguinrandomhouse.com/author/2157592"
  },
  {
    id: '2' as UserIdBrand,
    Fname: 'Sarah',
    Lname: 'Smith',
    username: 'sarahsmith',
    mail: 'sarah.smith@example.com',
    passward: 'MyPass@456',
  },
  {
    id: '3' as UserIdBrand,
    Fname: 'Michael',
    Lname: 'Johnson',
    username: 'mjohnson',
    mail: 'michael.johnson@example.com',
    passward: 'Strong#Pass789',
  },
  {
    id: '4' as UserIdBrand,
    Fname: 'Emily',
    Lname: 'Brown',
    username: 'emilybrown',
    mail: 'emily.brown@example.com',
    passward: 'Complex@Pass01',
  },
  {
    id: '5' as UserIdBrand,
    Fname: 'David',
    Lname: 'Wilson',
    username: 'dwilson',
    mail: 'david.wilson@example.com',
    passward: 'SecurePass$2024',
  },
  {
    id: '6' as UserIdBrand,
    Fname: 'Jessica',
    Lname: 'Martinez',
    username: 'jmartinez',
    mail: 'jessica.martinez@example.com',
    passward: 'NewPass!99',
  },
  {
    id: '7' as UserIdBrand,
    Fname: 'Robert',
    Lname: 'Garcia',
    username: 'rgarcia',
    mail: 'robert.garcia@example.com',
    passward: 'Valid@Password88',
  },
  {
    id: '8' as UserIdBrand,
    Fname: 'Amanda',
    Lname: 'Taylor',
    username: 'ataylor',
    mail: 'amanda.taylor@example.com',
    passward: 'TestPass@2024',
  },
];
