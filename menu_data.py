"""Complete, verified menu data extracted directly from Raja's Dosa House PDF menu.
77 numbered items + Mini Tiffin (₹180).
Note: Item #10 (Butter Masala Dosa) appeared with a print typo "-4" on the PDF menu;
flagged explicitly via price_note so the owner can confirm its live selling price.
"""

PARCEL_CHARGE = 5

MENU_CATEGORIES = [
    {"id": "all", "label": "All", "description": "Every tiffin, dosa, brew, and refreshment we serve fresh daily."},
    {"id": "pongal", "label": "Pongal", "description": "Slow-simmered morning classics enriched with pure desi ghee, pepper, and cashews."},
    {"id": "dosas", "label": "Dosas", "description": "Crisp cast-iron tawa dosas, Andhra pesarattu, lacy ravva, utappam, and signature podi creations."},
    {"id": "idly-vada", "label": "Idly & Vada", "description": "Steamed rice idlis, crisp medu vadas, and piping-hot amber sambar combinations."},
    {"id": "tiffin-specials", "label": "More Tiffins", "description": "Morning pooris, evening chapathi, parota, chole puri, and our grand Mini Tiffin platter."},
    {"id": "tea-coffee", "label": "Tea & Coffee", "description": "Brass-davara filter coffee, strong single tea, badam milk, and warm comfort brews."},
    {"id": "cool-drinks", "label": "Cool Drinks", "description": "Chilled buttermilk, cool badam milk, and road-trip refreshments for the Tirumala drive."},
]

# Fields:
# num, name, price, category, timing ('all'|'morning'|'evening'), featured, badge, editorial_note, image, price_note
MENU_ITEMS = [
    # --- DOSAS (1–35, 56–61) ---
    {"num": 1, "name": "Plain Dosa", "price": 60, "category": "dosas", "timing": "all", "featured": False},
    {"num": 2, "name": "Ghee Plain Dosa", "price": 110, "category": "dosas", "timing": "all", "featured": False},
    {"num": 3, "name": "Masala Dosa", "price": 70, "category": "dosas", "timing": "all", "featured": True, "badge": "Classic Favourite", "editorial_note": "Crisp golden crepe wrapped around warmly spiced potato masala, roasted to a delicate crunch and served with three house chutneys.", "image": "/images/hero-dosa.jpg"},
    {"num": 4, "name": "Karam Dosa", "price": 70, "category": "dosas", "timing": "all", "featured": False},
    {"num": 5, "name": "Onion Dosa", "price": 70, "category": "dosas", "timing": "all", "featured": False},
    {"num": 6, "name": "Ghee Masala Dosa", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 7, "name": "Ghee Karam Dosa", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 8, "name": "Ghee Onion Dosa", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 9, "name": "Butter Dosa", "price": 120, "category": "dosas", "timing": "all", "featured": False},
    {"num": 10, "name": "Butter Masala Dosa", "price": 130, "category": "dosas", "timing": "all", "featured": False, "price_note": "PDF print showed '-4' (typo); set to ₹130 pending owner confirmation."},
    {"num": 11, "name": "Kaju Podi Dosa", "price": 150, "category": "dosas", "timing": "all", "featured": False},
    {"num": 12, "name": "Ghee Kaju Podi Dosa", "price": 190, "category": "dosas", "timing": "all", "featured": True, "badge": "Signature Icon", "editorial_note": "Our boldest creation: roasted whole cashews, stone-ground spiced gun-powder podi, and generous streams of pure ghee seared onto a lacy crisp dosa.", "image": "/images/ghee-kaju-podi.jpg"},
    {"num": 13, "name": "Pesarattu", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 14, "name": "Ghee Pesarattu", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 15, "name": "Onion Pesarattu", "price": 90, "category": "dosas", "timing": "all", "featured": False},
    {"num": 16, "name": "Ghee Onion Pesarattu", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 17, "name": "Masala Pesarattu", "price": 90, "category": "dosas", "timing": "all", "featured": False},
    {"num": 18, "name": "Ghee Masala Pesarattu", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 19, "name": "Cheese Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 20, "name": "Paneer Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 21, "name": "Ghee Paneer Dosa", "price": 190, "category": "dosas", "timing": "all", "featured": False},
    {"num": 22, "name": "Set Dosa", "price": 90, "category": "dosas", "timing": "all", "featured": False},
    {"num": 23, "name": "Ghee Set Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 24, "name": "Ravva Dosa", "price": 80, "category": "dosas", "timing": "all", "featured": True, "badge": "Lacy Crisp Classic", "editorial_note": "Crisp perforated semolina ravva dosa alongside vibrant green-gram Andhra pesarattu, served with coconut chutney, fiery ginger chutney, and steaming sambar.", "image": "/images/ravva-pesarattu.jpg"},
    {"num": 25, "name": "Ghee Ravva Dosa", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 26, "name": "Onion Ravva Dosa", "price": 90, "category": "dosas", "timing": "all", "featured": False},
    {"num": 27, "name": "Ghee Onion Ravva Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 28, "name": "Ravva Masala Dosa", "price": 90, "category": "dosas", "timing": "all", "featured": False},
    {"num": 29, "name": "Ghee Ravva Masala Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 30, "name": "Butter Ravva Dosa", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 31, "name": "Butter Onion Ravva Dosa", "price": 160, "category": "dosas", "timing": "all", "featured": False, "subtitle": "Butter Masala Ravva Dosa"},
    {"num": 32, "name": "Onion Utappam", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 33, "name": "Ghee Onion Utappam", "price": 130, "category": "dosas", "timing": "all", "featured": False},
    {"num": 34, "name": "Tomato Utappam", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 35, "name": "Ghee Tomato Utappam", "price": 130, "category": "dosas", "timing": "all", "featured": False},

    # --- IDLY & VADA (36–47, 62) ---
    {"num": 36, "name": "Idly (2)", "price": 40, "category": "idly-vada", "timing": "all", "featured": False},
    {"num": 37, "name": "Ghee Idly (2)", "price": 70, "category": "idly-vada", "timing": "all", "featured": False},
    {"num": 38, "name": "Sambar Idly (2)", "price": 60, "category": "idly-vada", "timing": "all", "featured": False},
    {"num": 39, "name": "2 Idly + 1 Vada", "price": 70, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 40, "name": "Sambar 2 Idly + 1 Vada", "price": 80, "category": "idly-vada", "timing": "morning", "featured": True, "badge": "Morning Classic", "editorial_note": "Two feather-soft steamed idlis paired with a golden crackling medu vada, generously soaked in aromatic amber sambar and tempered with fresh ghee.", "image": "/images/sambar-idly-vada.jpg"},
    {"num": 41, "name": "(1) Idly (1) Vada", "price": 50, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 42, "name": "Sambar (1) Idly (1) Vada", "price": 60, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 43, "name": "Idly (1)", "price": 20, "category": "idly-vada", "timing": "all", "featured": False},
    {"num": 44, "name": "Vada (2)", "price": 70, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 45, "name": "Vada (1)", "price": 35, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 46, "name": "Sambar Vada (2)", "price": 90, "category": "idly-vada", "timing": "morning", "featured": False},
    {"num": 47, "name": "Sambar Vada (1)", "price": 45, "category": "idly-vada", "timing": "morning", "featured": False},

    # --- PONGAL (48–49) ---
    {"num": 48, "name": "Pure Ghee Pongal", "price": 70, "category": "pongal", "timing": "morning", "featured": True, "badge": "The #1 Craze • Limited Daily Batch", "editorial_note": "Velvety rice and moong dal slow-simmered before sunrise, finished with pooling desi ghee, toasted whole cashews, cracked Tellicherry pepper, and curry leaves. Sells out every morning.", "image": "/images/ghee-pongal.jpg"},
    {"num": 49, "name": "Vada, Pongal", "price": 90, "category": "pongal", "timing": "morning", "featured": True, "badge": "Breakfast Pairing", "editorial_note": "Our cult-favourite warm ghee pongal plated beside a freshly fried crisp medu vada, served with steaming sambar and fresh coconut chutney.", "image": "/images/ghee-pongal.jpg"},

    # --- MORE TIFFINS (50–55, 63–64, MINI TIFFIN) ---
    {"num": 50, "name": "Poori", "price": 70, "category": "tiffin-specials", "timing": "morning", "featured": False},
    {"num": 51, "name": "Poori (1)", "price": 35, "category": "tiffin-specials", "timing": "morning", "featured": False},
    {"num": 52, "name": "Chapathi", "price": 70, "category": "tiffin-specials", "timing": "evening", "featured": False},
    {"num": 53, "name": "Parota", "price": 70, "category": "tiffin-specials", "timing": "evening", "featured": False},
    {"num": 54, "name": "Chole Puri", "price": 90, "category": "tiffin-specials", "timing": "evening", "featured": False},
    {"num": 55, "name": "Poori & Chole Curry", "price": 110, "category": "tiffin-specials", "timing": "evening", "featured": False},

    # --- CUT DOSAS (56–61) ---
    {"num": 56, "name": "Masala Dosa Cut", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 57, "name": "Onion Dosa Cut", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 58, "name": "Karam Dosa Cut", "price": 80, "category": "dosas", "timing": "all", "featured": False},
    {"num": 59, "name": "Ghee Masala Dosa Cut", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 60, "name": "Ghee Onion Dosa Cut", "price": 140, "category": "dosas", "timing": "all", "featured": False},
    {"num": 61, "name": "Ghee Karam Dosa Cut", "price": 140, "category": "dosas", "timing": "all", "featured": False},

    # --- SINGLE EXTRAS (62–64) ---
    {"num": 62, "name": "Sambar Idly (1)", "price": 30, "category": "idly-vada", "timing": "all", "featured": False},
    {"num": 63, "name": "Chapathi (1)", "price": 40, "category": "tiffin-specials", "timing": "evening", "featured": False},
    {"num": 64, "name": "Parota (1)", "price": 40, "category": "tiffin-specials", "timing": "evening", "featured": False},

    # --- TEA & COFFEE (65–71) ---
    {"num": 65, "name": "Tea", "price": 15, "category": "tea-coffee", "timing": "all", "featured": False},
    {"num": 66, "name": "Filter Coffee", "price": 20, "category": "tea-coffee", "timing": "all", "featured": True, "badge": "House Brew", "editorial_note": "Freshly pressed South Indian decoction blended with farm milk and pulled high between gleaming brass davara tumblers for a thick, velvety froth.", "image": "/images/filter-coffee.jpg"},
    {"num": 67, "name": "Boost", "price": 20, "category": "tea-coffee", "timing": "all", "featured": False},
    {"num": 68, "name": "Horlicks", "price": 20, "category": "tea-coffee", "timing": "all", "featured": False},
    {"num": 69, "name": "Badam Milk", "price": 20, "category": "tea-coffee", "timing": "all", "featured": False},
    {"num": 70, "name": "Milk", "price": 15, "category": "tea-coffee", "timing": "all", "featured": False},
    {"num": 71, "name": "Single Tea", "price": 10, "category": "tea-coffee", "timing": "all", "featured": False},

    # --- COOL DRINKS (72–77) ---
    {"num": 72, "name": "Water Bottle", "price": 20, "category": "cool-drinks", "timing": "all", "featured": False},
    {"num": 73, "name": "Cool Water Bottle", "price": 25, "category": "cool-drinks", "timing": "all", "featured": False},
    {"num": 74, "name": "Cool Drink", "price": 25, "category": "cool-drinks", "timing": "all", "featured": False},
    {"num": 75, "name": "Butter Milk", "price": 35, "category": "cool-drinks", "timing": "all", "featured": True, "badge": "Chilled Refreshment", "editorial_note": "Cool spiced buttermilk (majjiga) tempered with curry leaves, roasted cumin, and ginger alongside chilled saffron badam milk.", "image": "/images/cool-drinks.jpg"},
    {"num": 76, "name": "Maaza / Pulpy", "price": 30, "category": "cool-drinks", "timing": "all", "featured": False},
    {"num": 77, "name": "Cool Badam Milk", "price": 40, "category": "cool-drinks", "timing": "all", "featured": False},

    # --- SPECIAL PLATTER ---
    {"num": 78, "name": "Mini Tiffin", "price": 180, "category": "tiffin-specials", "timing": "morning", "featured": True, "badge": "The Complete Platter", "editorial_note": "One golden folded dosa, one soft steamed idli, one crisp medu vada, a brass bowl of pure ghee pongal, and one puffed poori — served with coconut chutney, ginger chutney, and steaming sambar.", "image": "/images/mini-tiffin.jpg", "code_label": "SPECIAL"},
]
