insert into public.boutique_products(legacy_key,name,name_en,category,display_order,published,photos,variants)
select legacy_key,name,name_en,category,display_order,published,photos,variants
from jsonb_populate_recordset(null::public.boutique_products, $catalog$
[
  {
    "legacy_key": "shirt",
    "name": "T-shirt FSA",
    "name_en": "FSA T-shirt",
    "category": "vetements",
    "display_order": 0,
    "published": true,
    "photos": [
      {
        "path": "legacy/tshirt_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/tshirt_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "hoodie",
    "name": "Pull à capuche FSA",
    "name_en": "FSA Hoodie",
    "category": "vetements",
    "display_order": 1,
    "published": true,
    "photos": [
      {
        "path": "legacy/sweat_capuche_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/sweat_capuche_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "sweat",
    "name": "Pull FSA",
    "name_en": "FSA Sweatshirt",
    "category": "vetements",
    "display_order": 2,
    "published": true,
    "photos": [
      {
        "path": "legacy/pull_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/pull_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "cap",
    "name": "Casquette FSA",
    "name_en": "FSA Snapback Cap",
    "category": "accessoires",
    "display_order": 3,
    "published": true,
    "photos": [
      {
        "path": "legacy/casquette_NY_blanche.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/casquette_NY_FSA.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "beanie",
    "name": "Bonnet FSA",
    "name_en": "FSA Beanie",
    "category": "accessoires",
    "display_order": 4,
    "published": true,
    "photos": [
      {
        "path": "legacy/bonnet_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/bonnet_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "mug",
    "name": "Mug FSA",
    "name_en": "FSA Mug",
    "category": "accessoires",
    "display_order": 5,
    "published": true,
    "photos": [
      {
        "path": "legacy/mug_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/mug_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "notebook",
    "name": "Cahier de notes FSA",
    "name_en": "FSA Notebook",
    "category": "papeterie",
    "display_order": 6,
    "published": true,
    "photos": [
      {
        "path": "legacy/cahier_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/cahier_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "pen",
    "name": "Stylo FSA",
    "name_en": "FSA Pen",
    "category": "papeterie",
    "display_order": 7,
    "published": true,
    "photos": [
      {
        "path": "legacy/stylo_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/stylo_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "jacket",
    "name": "Veste FSA",
    "name_en": null,
    "category": "vetements",
    "display_order": 8,
    "published": true,
    "photos": [
      {
        "path": "legacy/veste_blanche.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/veste_noire.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "joggers",
    "name": "Jogging FSA",
    "name_en": null,
    "category": "vetements",
    "display_order": 9,
    "published": true,
    "photos": [
      {
        "path": "legacy/jogging_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/jogging_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "shorts",
    "name": "Short FSA",
    "name_en": null,
    "category": "vetements",
    "display_order": 10,
    "published": true,
    "photos": [
      {
        "path": "legacy/short_blanc.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      },
      {
        "path": "legacy/short_noir.png",
        "color": "Noir",
        "side": "other",
        "main": false
      }
    ],
    "variants": [
      {
        "color": "Noir",
        "size": "",
        "audience": "",
        "quantity": null
      },
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  },
  {
    "legacy_key": "jersey",
    "name": "Maillot extérieur FSA",
    "name_en": "FSA Away Jersey",
    "category": "vetements",
    "display_order": 11,
    "published": true,
    "photos": [
      {
        "path": "legacy/maillot_blanc_FSA.png",
        "color": "Blanc",
        "side": "other",
        "main": true
      }
    ],
    "variants": [
      {
        "color": "Blanc",
        "size": "",
        "audience": "",
        "quantity": null
      }
    ]
  }
]
$catalog$)
on conflict (legacy_key) do nothing;
