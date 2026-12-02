const pinkRoseHero = '/images/pink-rose-hero.jpg';
const heroBanner = '/images/hero-banner.jpg';
const roseBouquet = '/images/rose-bouquet.jpg';
const crimsonRoseBox = '/images/crimson-rose-box.jpg';
const birthdayFlowers = '/images/birthday-flowers.jpg';
const anniversaryFlowers = '/images/anniversary-flowers.jpg';
const weddingFlowers = '/images/wedding-flowers.jpg';
const peonyDelight = '/images/peony-delight.jpg';
const lilyFlowers = '/images/lily-flowers.jpg';
const pottedOrchid = '/images/potted-orchid.jpg';
const pinkOrchid = '/images/pink-orchid.jpg';
const whiteOrchid = '/images/white-orchid.jpg';
const mixedBouquets = '/images/mixed-bouquets.jpg';
const premiumArrangements = '/images/premium-arrangements.jpg';
const atelierCraft = '/images/atelier-craft.jpg';

const IMAGE_KEYS = [
  'pink-rose-hero',
  'hero-banner',
  'rose-bouquet',
  'crimson-rose-box',
  'birthday-flowers',
  'anniversary-flowers',
  'wedding-flowers',
  'peony-delight',
  'lily-flowers',
  'potted-orchid',
  'pink-orchid',
  'white-orchid',
  'mixed-bouquets',
  'premium-arrangements',
  'atelier-craft',
];

export const ATELIER_IMAGE_GALLERY = [
  { label: 'Blush Roses', url: roseBouquet },
  { label: 'Peach Garden Roses', url: birthdayFlowers },
  { label: 'Crimson & Pink Roses', url: crimsonRoseBox },
  { label: 'Tulips & Blooms', url: anniversaryFlowers },
  { label: 'Bridal Ivory', url: weddingFlowers },
  { label: 'Stargazer Lilies', url: peonyDelight },
  { label: 'White Lilies', url: lilyFlowers },
  { label: 'White Orchid', url: pottedOrchid },
  { label: 'Pink Orchid', url: pinkOrchid },
  { label: 'Mixed Meadow', url: mixedBouquets },
  { label: 'Luxury Arrangement', url: premiumArrangements },
  { label: 'Atelier Craft', url: atelierCraft },
];

/**
 * Normalizes legacy Vite dev paths (/src/Assets/images/...) or hashed /assets/... paths
 * to stable /images/*.jpg URLs so images load reliably across localhost, Vercel, and Firestore.
 */
export function resolveFloralImage(rawUrl, fallbackHint = '') {
  if (typeof rawUrl === 'string' && rawUrl.trim()) {
    const trimmed = rawUrl.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image/')) {
      return trimmed;
    }
    for (const key of IMAGE_KEYS) {
      if (trimmed.includes(key)) {
        return `/images/${key}.jpg`;
      }
    }
    if (trimmed.startsWith('/images/')) {
      return trimmed;
    }
  }

  const hint = String(fallbackHint || '').toLowerCase();
  if (hint.includes('orchid')) return pottedOrchid;
  if (hint.includes('lily') || hint.includes('lilies')) return peonyDelight;
  if (hint.includes('wedding') || hint.includes('bridal')) return weddingFlowers;
  if (hint.includes('birthday')) return birthdayFlowers;
  if (hint.includes('anniversary')) return anniversaryFlowers;
  if (hint.includes('mixed')) return mixedBouquets;
  if (hint.includes('premium') || hint.includes('imperial')) return premiumArrangements;
  if (hint.includes('atelier') || hint.includes('about')) return atelierCraft;
  return roseBouquet;
}

export const BRAND_IMAGES = {
  heroMain: birthdayFlowers,
  heroEditorial: pinkRoseHero,
  atelierCraft,
  bridalFeature: heroBanner,
};

export const DEFAULT_SITE_CONTENT = {
  announcementText: 'Fresh Daily Blooms',
  brandTitle: 'ART SWARAJ',
  brandSubtitle: 'Flowers',
  heroBadge: 'Art Swaraj Flowers Atelier',
  heroHeading: 'Flowers That Speak From The Heart',
  heroSubtitle: 'Beautiful Blooms For Every Special Moment',
  heroDescription:
    'Hand-tied garden roses, fragrant lilies, and sculptural Phalaenopsis orchids wrapped in silk-tied cream linen and delivered chilled within 20 KM of our atelier.',
  heroButtonText: 'Shop Now',
  heroSecondaryButtonText: 'Explore Luxury Editions',
  heroImageUrl: birthdayFlowers,
  heroCardBadge: 'Signature Harvest',
  heroCardTitle: 'Peach Champagne Garden Roses',
  aboutTagline: 'Our Heritage & Atelier',
  aboutHeading: 'Crafting Luxury Floristry Where Indian Warmth Meets Parisian Grace',
  aboutParagraph1:
    'Founded as a boutique botanical studio, ART SWARAJ FLOWERS was born from a simple belief: gifting flowers should feel as intimate and unforgettable as gifting fine art.',
  aboutParagraph2:
    'Every morning at 5:30 AM, our floral artisans inspect newly arrived roses, fragrant lilies, and Phalaenopsis orchids by hand—conditioning each stem in chilled floral baths before composing bespoke bouquets for anniversaries, weddings, birthdays, and quiet moments of gratitude.',
  aboutImageUrl: atelierCraft,
  contactEmail: 'concierge@artswarajflowers.com',
  contactHours: 'Mon – Sun: 7:00 AM – 11:00 PM IST',
  footerTagline:
    'An international-standard luxury floral atelier crafting poetry in fresh petals—hand-tied bouquets, exotic orchids, and bespoke celebration florals.',
};

export const CATEGORIES = [
  {
    id: 'rose-bouquets',
    name: 'Rose Bouquets',
    tagline: 'Velvet Ecuadorian & garden roses',
    description: 'Hand-selected long-stemmed roses wrapped in bespoke linen & silk ribbon.',
    image: roseBouquet,
  },
  {
    id: 'birthday-flowers',
    name: 'Birthday Flowers',
    tagline: 'Joyful pastel & radiant blooms',
    description: 'Celebratory bouquets crafted to bring warmth and smiles on their special day.',
    image: birthdayFlowers,
  },
  {
    id: 'anniversary-flowers',
    name: 'Anniversary Flowers',
    tagline: 'Romantic, timeless declarations',
    description: 'Poetic arrangements celebrating milestones, devotion, and cherished memories.',
    image: anniversaryFlowers,
  },
  {
    id: 'wedding-flowers',
    name: 'Wedding Flowers',
    tagline: 'Ethereal bridal & ceremony florals',
    description: 'Delicate ivory florals and hand-tied bridal posies designed for unforgettable vows.',
    image: weddingFlowers,
  },
  {
    id: 'lily-flowers',
    name: 'Lily Flowers',
    tagline: 'Fragrant Oriental & Stargazer stems',
    description: 'Luminous, sweet-scented lilies arranged to perfume any room with grace.',
    image: peonyDelight,
  },
  {
    id: 'orchid-flowers',
    name: 'Orchid Flowers',
    tagline: 'Exotic cascading Phalaenopsis',
    description: 'Sculptural orchids symbolizing refined luxury and enduring elegance.',
    image: pottedOrchid,
  },
  {
    id: 'mixed-bouquets',
    name: 'Mixed Bouquets',
    tagline: 'Artisan seasonal meadow blends',
    description: 'Harmonious textures of roses, dahlias, lisianthus, and wild botanical greenery.',
    image: mixedBouquets,
  },
  {
    id: 'premium-arrangements',
    name: 'Premium Flower Arrangements',
    tagline: 'Signature luxury centerpiece boxes',
    description: 'Grand sculptural arrangements curated by master florists for unforgettable gifting.',
    image: premiumArrangements,
  },
];

export const PRODUCTS = [
  {
    id: 'swaraj-01',
    name: 'Roseraie Blush Velvet Bouquet',
    category: 'Rose Bouquets',
    price: 2499,
    originalPrice: 3199,
    discount: 22,
    rating: 4.9,
    reviewCount: 148,
    image: roseBouquet,
    gallery: [roseBouquet, pinkRoseHero, birthdayFlowers],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: '24 Premium Stems',
    vaseLife: '7–9 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Soft dusty-pink garden roses paired with delicate baby’s breath and satin ribbon.',
    description:
      'Handcrafted in our signature atelier, the Roseraie Blush Velvet Bouquet pairs twenty-four farm-fresh pastel pink roses with airy white waxflowers and silky organza ribbon. Each stem is conditioned in cold spring water for lasting brilliance.',
    careInstructions: [
      'Trim stems diagonally by 2 cm under cool running water.',
      'Refresh vase water every 48 hours and add the included floral nourishment sachet.',
      'Keep away from direct afternoon sunlight and ripening fruit.',
    ],
    occasions: ['Romance', 'Thank You', 'Just Because'],
  },
  {
    id: 'swaraj-02',
    name: 'Crimson & Rose Imperial Box',
    category: 'Rose Bouquets',
    price: 3299,
    originalPrice: 3999,
    discount: 18,
    rating: 4.8,
    reviewCount: 112,
    image: crimsonRoseBox,
    gallery: [crimsonRoseBox, roseBouquet, pinkRoseHero],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: '30 Velvet Roses',
    vaseLife: '7–10 Days Fresh',
    deliveryBadge: 'Midnight & Same-Day',
    shortDescription: 'Opulent crimson and blush roses hand-arranged for grand romantic gestures.',
    description:
      'A rich duet of velvety crimson and blush pink roses harvested at peak bloom. Designed to express deep affection, it arrives with a keepsake wax-sealed note card.',
    careInstructions: [
      'Mist petals lightly once a day for supple radiance.',
      'Top up floral water reservoir every two days.',
      'Display in a cool, airy living space.',
    ],
    occasions: ['Love & Romance', 'Proposal', 'Valentine'],
  },
  {
    id: 'swaraj-03',
    name: 'Peach Champagne Celebration',
    category: 'Birthday Flowers',
    price: 2799,
    originalPrice: 3499,
    discount: 20,
    rating: 5.0,
    reviewCount: 186,
    image: birthdayFlowers,
    gallery: [birthdayFlowers, premiumArrangements, roseBouquet],
    isBestSeller: true,
    isNewArrival: true,
    stemsCount: '20 Garden Roses',
    vaseLife: '8–10 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Ruffled apricot-peach David Austin style garden roses glowing with warm celebration.',
    description:
      'Our most-gifted birthday creation features lush, multi-petaled peach champagne garden roses radiating golden warmth. Wrapped in cream linen paper with hand-lettered celebratory calligraphy.',
    careInstructions: [
      'Place in a clean glass vase filled three-quarters with cool water.',
      'Remove submerged leaves so water stays crystal clear.',
      'Re-cut stems every three days for maximum hydration.',
    ],
    occasions: ['Birthday', 'Milestone', 'Housewarming'],
  },
  {
    id: 'swaraj-04',
    name: 'Pastel Confetti Tulip Posy',
    category: 'Birthday Flowers',
    price: 2199,
    originalPrice: 2699,
    discount: 19,
    rating: 4.7,
    reviewCount: 79,
    image: anniversaryFlowers,
    gallery: [anniversaryFlowers, birthdayFlowers, mixedBouquets],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: '18 Dutch Tulips',
    vaseLife: '6–8 Days Fresh',
    deliveryBadge: 'Next-Day & Same-Day',
    shortDescription: 'Cheerful coral, plum, and buttercup Dutch tulips wrapped in boutique kraft linen.',
    description:
      'Playful yet refined, this colorful Dutch tulip medley brings crisp botanical joy to birthday mornings. Tulips continue to gracefully stretch and turn toward natural light inside your home.',
    careInstructions: [
      'Use cold water in a tall vase to support graceful tulip stems.',
      'Avoid warm drafts or radiator heat.',
      'Change water every two days.',
    ],
    occasions: ['Birthday', 'Cheer Up', 'Congratulations'],
  },
  {
    id: 'swaraj-05',
    name: 'Eternal Devotion Rose & Ivory Trio',
    category: 'Anniversary Flowers',
    price: 3499,
    originalPrice: 4399,
    discount: 20,
    rating: 4.9,
    reviewCount: 134,
    image: heroBanner,
    gallery: [heroBanner, birthdayFlowers, crimsonRoseBox],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: '28 Luxury Blooms',
    vaseLife: '8–10 Days Fresh',
    deliveryBadge: 'Priority Courier',
    shortDescription: 'Cream and blush pink roses woven with airy gypsophila for unforgettable anniversaries.',
    description:
      'Inspired by timeless love letters, Eternal Devotion blends luminous ivory garden roses with soft raspberry-blush blooms and cloud-like baby’s breath.',
    careInstructions: [
      'Trim 1.5 cm off each stem before placing in fresh water.',
      'Keep in indirect daylight to preserve delicate ivory edges.',
      'Include the complimentary rose food packet.',
    ],
    occasions: ['Anniversary', 'Romantic Evening', 'Vow Renewal'],
  },
  {
    id: 'swaraj-06',
    name: 'Midnight Romance Tulip & Rose Wrap',
    category: 'Anniversary Flowers',
    price: 2899,
    originalPrice: 3599,
    discount: 19,
    rating: 4.8,
    reviewCount: 64,
    image: pinkRoseHero,
    gallery: [pinkRoseHero, roseBouquet, anniversaryFlowers],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: '22 Imported Stems',
    vaseLife: '7–9 Days Fresh',
    deliveryBadge: 'Midnight Available',
    shortDescription: 'Porcelain-pink sweet avalanche roses nestled in luxury obsidian-sheen atelier wrap.',
    description:
      'Designed for dramatic evening reveals, porcelain-pink long-stemmed roses are enveloped in sleek dark botanical wrap with pearl-white edging.',
    careInstructions: [
      'Unwrap gently after presentation and hydrate immediately.',
      'Snip stems at a 45-degree angle.',
      'Store overnight in a cool room for extended bloom life.',
    ],
    occasions: ['Anniversary', 'Date Night', 'Gala'],
  },
  {
    id: 'swaraj-07',
    name: 'Ivory Whisper Bridal Bouquet',
    category: 'Wedding Flowers',
    price: 4499,
    originalPrice: 5499,
    discount: 18,
    rating: 5.0,
    reviewCount: 92,
    image: weddingFlowers,
    gallery: [weddingFlowers, heroBanner, whiteOrchid],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: 'Cloud Gypsophila & Pearl',
    vaseLife: '7–12 Days Fresh',
    deliveryBadge: 'Bespoke Scheduled',
    shortDescription: 'Cloud-soft white baby’s breath hand-tied in pearl-embellished cream satin.',
    description:
      'A dreamy, minimalist bridal composition crafted from misty white gypsophila clouds and finished with an ivory pearl-pinned satin stem wrap. Effortlessly photogenic from ceremony to reception.',
    careInstructions: [
      'Keep stem ends hydrated in shallow cool water until ceremony time.',
      'Blot stems dry with a linen cloth prior to carrying.',
      'Hang upside down afterwards if preserving as a keepsake.',
    ],
    occasions: ['Wedding', 'Engagement', 'Bridal Shower'],
  },
  {
    id: 'swaraj-08',
    name: 'Atelier Bride Couture Posy',
    category: 'Wedding Flowers',
    price: 5299,
    originalPrice: 6499,
    discount: 18,
    rating: 4.9,
    reviewCount: 57,
    image: atelierCraft,
    gallery: [atelierCraft, weddingFlowers, heroBanner],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: '32 Couture Stems',
    vaseLife: '7–9 Days Fresh',
    deliveryBadge: 'White-Glove Atelier',
    shortDescription: 'Pink spray roses and sculpted wedding greens custom-finished by our master florists.',
    description:
      'Bespoke wedding floristry tailored for receptions, sangeet gifting, and bridal entrances. Hand-gathered stems are presented in crystal glassware or raw silk ties.',
    careInstructions: [
      'Mist lightly two hours prior to the ceremony.',
      'Store in air-conditioned comfort before photography.',
      'Refresh water daily post-event.',
    ],
    occasions: ['Wedding', 'Reception', 'Bridal Party'],
  },
  {
    id: 'swaraj-09',
    name: 'Stargazer Pink Lily Grace',
    category: 'Lily Flowers',
    price: 2399,
    originalPrice: 2999,
    discount: 20,
    rating: 4.9,
    reviewCount: 103,
    image: peonyDelight,
    gallery: [peonyDelight, lilyFlowers, premiumArrangements],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: '10 Fragrant Stems',
    vaseLife: '9–12 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Dramatic crimson-pink Stargazer lilies with lush emerald foliage and sweet perfume.',
    description:
      'Sent in bud-and-bloom stage so you witness every star-shaped petal unfurl over the week. Each Stargazer stem carries 3 to 5 generous, intoxicatingly fragrant blossoms.',
    careInstructions: [
      'Gently remove orange pollen anthers once blooms open to prevent staining.',
      'Use a tall vase with plenty of clean water.',
      'Re-trim stems by 1 cm every three days.',
    ],
    occasions: ['Sympathy & Care', 'Housewarming', 'Mother’s Day'],
  },
  {
    id: 'swaraj-10',
    name: 'Porcelain White Lily Symphony',
    category: 'Lily Flowers',
    price: 2699,
    originalPrice: 3299,
    discount: 18,
    rating: 4.8,
    reviewCount: 68,
    image: lilyFlowers,
    gallery: [lilyFlowers, whiteOrchid, peonyDelight],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: '12 Pure White Stems',
    vaseLife: '8–11 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Luminous ivory-white blossoms radiating serenity, purity, and architectural poise.',
    description:
      'Clean, serene, and sculptural—Porcelain White Lily Symphony elevates minimalist interiors, executive gifts, and peaceful wellness sanctuaries.',
    careInstructions: [
      'Keep in bright, indirect light away from heat.',
      'Refresh water every 48 hours.',
      'Remove spent blooms promptly to encourage upper buds.',
    ],
    occasions: ['Peace & Serenity', 'Corporate Gift', 'Home Styling'],
  },
  {
    id: 'swaraj-11',
    name: 'Royal White Phalaenopsis Orchid',
    category: 'Orchid Flowers',
    price: 3899,
    originalPrice: 4799,
    discount: 19,
    rating: 5.0,
    reviewCount: 121,
    image: pottedOrchid,
    gallery: [pottedOrchid, whiteOrchid, pinkOrchid],
    isBestSeller: true,
    isNewArrival: false,
    stemsCount: 'Twin Blooming Spikes',
    vaseLife: '4–6 Weeks Blooming',
    deliveryBadge: 'Hand-Delivered',
    shortDescription: 'Snow-white moth orchid with deep plum-crimson lip in a luxury studio presentation.',
    description:
      'A living sculpture of timeless grace. Our Royal White Phalaenopsis arrives in full aristocratic bloom with cascading butterfly petals and healthy silvery roots.',
    careInstructions: [
      'Water sparingly once weekly with 3 tablespoons of filtered water.',
      'Place in bright, dappled indoor light.',
      'Avoid standing water at the base of the roots.',
    ],
    occasions: ['Luxury Decor', 'Executive Gift', 'Housewarming'],
  },
  {
    id: 'swaraj-12',
    name: 'Magenta Queen Orchid Spike',
    category: 'Orchid Flowers',
    price: 3699,
    originalPrice: 4499,
    discount: 18,
    rating: 4.8,
    reviewCount: 74,
    image: pinkOrchid,
    gallery: [pinkOrchid, pottedOrchid, whiteOrchid],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: 'Cascading Exotic Spike',
    vaseLife: '4–6 Weeks Blooming',
    deliveryBadge: 'Hand-Delivered',
    shortDescription: 'Intricately veined fuchsia and ivory Phalaenopsis orchid with emerging buds.',
    description:
      'Prized by collectors, this speckled magenta orchid exhibits mosaic petal patterns and multiple unopened buds that continue blooming week after week.',
    careInstructions: [
      'Mist aerial roots twice weekly in dry air-conditioned rooms.',
      'Keep temperatures comfortable between 18°C and 26°C.',
      'Wipe glossy leaves gently with a damp soft cloth.',
    ],
    occasions: ['Congratulations', 'Birthday', 'Artful Living'],
  },
  {
    id: 'swaraj-13',
    name: 'Golden Hour Meadow Bouquet',
    category: 'Mixed Bouquets',
    price: 2599,
    originalPrice: 3199,
    discount: 19,
    rating: 4.9,
    reviewCount: 95,
    image: mixedBouquets,
    gallery: [mixedBouquets, anniversaryFlowers, birthdayFlowers],
    isBestSeller: true,
    isNewArrival: true,
    stemsCount: '25 Seasonal Stems',
    vaseLife: '7–9 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Cream dahlias, dusty-rose florals, and wild berries bathed in warm amber hues.',
    description:
      'Like an autumn sunset captured in petals, Golden Hour brings together pompon dahlias, velvet crimson accents, and wild woodland foliage in an organic sculptural silhouette.',
    careInstructions: [
      'Strip lower foliage below the waterline.',
      'Display in a wide-mouth ceramic vase.',
      'Top up fresh water daily as dahlias drink generously.',
    ],
    occasions: ['Dinner Host', 'Thank You', 'Seasonal Refresh'],
  },
  {
    id: 'swaraj-14',
    name: 'Lisianthus & Blush Chrysanthemum Medley',
    category: 'Mixed Bouquets',
    price: 2299,
    originalPrice: 2899,
    discount: 21,
    rating: 4.8,
    reviewCount: 83,
    image: premiumArrangements,
    gallery: [premiumArrangements, roseBouquet, mixedBouquets],
    isBestSeller: false,
    isNewArrival: false,
    stemsCount: '24 Pastel Stems',
    vaseLife: '9–12 Days Fresh',
    deliveryBadge: 'Same-Day Express',
    shortDescription: 'Ruffled pastel pink lisianthus, blush mums, and berry statice in airy harmony.',
    description:
      'Soft textures and long-lasting blooms make this our longest-lived mixed bouquet. Delicate ruffled lisianthus petals open alongside clouds of blush pink chrysanthemums.',
    careInstructions: [
      'Trim stems cleanly every three days.',
      'Keep in cool ambient daylight.',
      'Enjoy up to two full weeks of crisp pastel color.',
    ],
    occasions: ['Get Well Soon', 'Mother’s Day', 'Home Decor'],
  },
  {
    id: 'swaraj-15',
    name: 'Art Swaraj Grand Imperial Ensemble',
    category: 'Premium Flower Arrangements',
    price: 5499,
    originalPrice: 6899,
    discount: 20,
    rating: 5.0,
    reviewCount: 164,
    image: premiumArrangements,
    gallery: [premiumArrangements, birthdayFlowers, pottedOrchid],
    isBestSeller: true,
    isNewArrival: true,
    stemsCount: '45+ Signature Stems',
    vaseLife: '9–12 Days Fresh',
    deliveryBadge: 'Chauffeur Delivered',
    shortDescription: 'Our flagship luxury centerpiece combining lisianthus, garden roses, and orchids.',
    description:
      'Designed for show-stopping moments, the Grand Imperial Ensemble is sculpted in our bespoke linen-textured atelier vessel with over forty-five premium imported blooms and embossed gold gift stationery.',
    careInstructions: [
      'Pour half a cup of fresh cool water into the center of the floral foam daily.',
      'Avoid direct sun or AC vents blowing directly onto petals.',
      'Delivered ready-to-display in a keepsake couture box.',
    ],
    occasions: ['VIP Gifting', 'Milestone Anniversary', 'Grand Opening'],
  },
  {
    id: 'swaraj-16',
    name: 'Luminous Ivory Orchid & Rose Centerpiece',
    category: 'Premium Flower Arrangements',
    price: 4899,
    originalPrice: 5999,
    discount: 18,
    rating: 4.9,
    reviewCount: 71,
    image: whiteOrchid,
    gallery: [whiteOrchid, heroBanner, weddingFlowers],
    isBestSeller: false,
    isNewArrival: true,
    stemsCount: '36 Couture Blooms',
    vaseLife: '10–14 Days Fresh',
    deliveryBadge: 'Chauffeur Delivered',
    shortDescription: 'Sculptural Phalaenopsis orchids nestled among ivory garden roses and silver foliage.',
    description:
      'Quiet luxury at its finest. Pure white Phalaenopsis orchid cascades float above lush ivory roses, curated for discerning interiors, boardrooms, and milestone celebrations.',
    careInstructions: [
      'Mist orchid blossoms delicately every other morning.',
      'Keep floral foam moist with filtered water.',
      'Enjoy effortless elegance straight out of the presentation box.',
    ],
    occasions: ['Luxury Interior', 'Wedding Gift', 'Executive Suite'],
  },
];

export const TESTIMONIALS = [
  {
    id: 't1',
    name: 'Ananya Deshmukh',
    city: 'Mumbai',
    occasion: 'Anniversary Gift',
    rating: 5,
    quote:
      'The Roseraie Blush Velvet Bouquet arrived like a work of art. The silk ribbon, handwritten card, and scent of fresh roses filled our entire home for ten days.',
  },
  {
    id: 't2',
    name: 'Rohan Malhotra',
    city: 'New Delhi',
    occasion: 'Birthday Surprise',
    rating: 5,
    quote:
      'Ordered Peach Champagne Celebration for my mother’s 60th birthday. Easily the most refined luxury florist presentation I have ever experienced in India.',
  },
  {
    id: 't3',
    name: 'Meera Krishnan',
    city: 'Bengaluru',
    occasion: 'Wedding Florals',
    rating: 5,
    quote:
      'Every petal on our Ivory Whisper Bridal Bouquet looked hand-painted. Art Swaraj delivered right on schedule with chilled packaging and zero wilting.',
  },
  {
    id: 't4',
    name: 'Kabir & Tara Sethi',
    city: 'Pune',
    occasion: 'Corporate & Home',
    rating: 5,
    quote:
      'Their Phalaenopsis orchids have been blooming on our dining console for over five weeks now. Worth every rupee for the unmatched freshness and care.',
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    title: 'Farm-to-Atelier Freshness',
    description:
      'Cut at dawn from sustainable highland farms and conditioned in cold-chain hydration chambers.',
    metric: '7–12 Days Bloom Guarantee',
  },
  {
    title: 'Master Floral Artisans',
    description:
      'Every bouquet is composed by hand by trained botanical designers—never mass-assembled.',
    metric: '100% Handcrafted',
  },
  {
    title: 'Same-Day & Midnight Delivery',
    description:
      'Temperature-controlled courier delivery across major Indian metros within 3–4 hours.',
    metric: 'Complimentary over ₹1,999',
  },
  {
    title: 'Signature Keepsake Presentation',
    description:
      'Wrapped in cream cotton linen, satin ribbons, and sealed with a custom calligraphy note.',
    metric: 'Zero Plastic Wraps',
  },
];

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
