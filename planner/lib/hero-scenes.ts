export interface HeroScene {
  id: 'delhi' | 'jaipur' | 'mumbai' | 'agra' | 'kolkata' | 'hyderabad' | 'bengaluru' | 'varanasi';
  city: string;
  landmark: string;
  src: string;
  alt: string;
  origin: string;
  originTime: string;
  destination: string;
  destinationTime: string;
  caption: string;
  credit: string;
}

export const HERO_SCENES: readonly HeroScene[] = [
  {
    id: 'delhi',
    city: 'New Delhi',
    landmark: 'India Gate',
    src: '/images/delhi.jpg',
    alt: 'Misty golden dawn light behind India Gate in New Delhi with heritage streetlamps',
    origin: 'NDLS · Ajmeri Gate',
    originTime: '09:05',
    destination: 'Habitat Centre · Gate 3',
    destinationTime: '09:28',
    caption: 'India Gate, New Delhi — sample corridor',
    credit: 'Photo: Sachin Ghai (CC BY-SA 4.0)',
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    landmark: 'Hawa Mahal',
    src: '/images/jaipur.jpg',
    alt: 'Early morning sunlight across Hawa Mahal and cobblestone bazaar street in Jaipur',
    origin: 'Noida Sector 62',
    originTime: '09:12',
    destination: 'C-Scheme, Jaipur',
    destinationTime: '13:40',
    caption: 'Hawa Mahal, Jaipur — intercity corridor',
    credit: 'Editorial dawn study · Clarion',
  },
  {
    id: 'mumbai',
    city: 'Mumbai',
    landmark: 'Gateway of India',
    src: '/images/mumbai.jpg',
    alt: 'Golden morning mist over the Gateway of India promenade and harbour ferries in Mumbai',
    origin: 'Dadar Western · Gate 2',
    originTime: '07:10',
    destination: 'Apollo Bunder · Pier 1',
    destinationTime: '07:54',
    caption: 'Gateway of India, Mumbai — harbour corridor',
    credit: 'Editorial dawn study · Clarion',
  },
  {
    id: 'agra',
    city: 'Agra',
    landmark: 'Taj East Bank',
    src: '/images/agra.jpg',
    alt: 'Taj Mahal domes rising above dense golden Yamuna river mist at dawn in Agra',
    origin: 'Agra Cantt · Platform 1',
    originTime: '06:25',
    destination: 'Shilpgram · Taj East Gate',
    destinationTime: '06:48',
    caption: 'Taj Mahal at Dawn, Agra — Yamuna corridor',
    credit: 'Photo: Sachin Ghai (CC BY-SA 4.0)',
  },
  {
    id: 'kolkata',
    city: 'Kolkata',
    landmark: 'Howrah Bridge',
    src: '/images/kolkata.jpg',
    alt: 'Howrah Bridge steel cantilever trusses emerging through warm river fog over the Hooghly',
    origin: 'Howrah Junction · Bay 3',
    originTime: '08:05',
    destination: 'Park Street Crossing',
    destinationTime: '08:36',
    caption: 'Howrah Bridge, Kolkata — Hooghly corridor',
    credit: 'Photo: Dey.sandip (CC BY-SA 3.0)',
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    landmark: 'Charminar',
    src: '/images/hyderabad.jpg',
    alt: 'Charminar minarets silhouetted in warm amber dawn fog with glowing streetlamps in Hyderabad',
    origin: 'Secunderabad Jn',
    originTime: '07:40',
    destination: 'Laad Bazaar · Charminar',
    destinationTime: '08:14',
    caption: 'Charminar, Hyderabad — Old City corridor',
    credit: 'Editorial dawn study · Clarion',
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    landmark: 'Vidhana Soudha',
    src: '/images/bengaluru.jpg',
    alt: 'Vidhana Soudha dome and columns emerging through golden dawn mist along Cubbon avenue',
    origin: 'KSR Bengaluru · Exit B',
    originTime: '07:20',
    destination: 'Indiranagar 100ft Rd',
    destinationTime: '07:55',
    caption: 'Vidhana Soudha, Bengaluru — central corridor',
    credit: 'Editorial dawn study · Clarion',
  },
  {
    id: 'varanasi',
    city: 'Varanasi',
    landmark: 'Ganga Ghat Dawn',
    src: '/images/varanasi.jpg',
    alt: 'Early morning wooden boat silhouetted on the calm misty Ganga river at sunrise in Varanasi',
    origin: 'Varanasi Cantt Station',
    originTime: '05:45',
    destination: 'Dashashwamedh Ghat',
    destinationTime: '06:12',
    caption: 'Ganga Sunrise, Varanasi — ghat corridor',
    credit: 'Photo: hyougushi (CC BY-SA 2.0)',
  },
];
