/* Shared, fictional recipe catalogue. No personal data. */
const C17_ING=[
 ['pomme','Pommes','Fruits',4,'#bc6264'],['fraise','Fraises','Fruits',6,'#d05f76'],['c17Orange','Oranges','Fruits',4,'#df9b4e'],
 ['carotte','Carottes','Légumes',3,'#da9857'],['patate','Pommes de terre','Légumes',4,'#be9c70'],['salade','Salades','Légumes',3,'#86a877'],['tomate','Tomates','Légumes',4,'#c45e58'],['radis','Radis','Légumes',3,'#b96b88'],['c17Herbs','Herbes','Légumes',2,'#83a17b'],
 ['lait','Lait','Produits laitiers',4,'#ede5d0'],['oeufs','Œufs','Produits laitiers',4,'#d6b98b'],['beurre','Beurre','Produits laitiers',4,'#e1c47b'],['c17Cheese','Fromage','Produits laitiers',5,'#e3bd68'],['c17Cream','Crème','Produits laitiers',4,'#f1e7c9'],
 ['farine','Farine','Farine et céréales',3,'#d8c8a9'],['pain','Pain','Farine et céréales',3,'#bc8b5a'],['c17Pasta','Pâtes','Farine et céréales',4,'#d9b966'],['c17Rice','Riz','Farine et céréales',4,'#ded2b6'],
 ['c17Fish','Poisson frais','Poissons',6,'#80a7b2'],['c17Salmon','Saumon','Poissons',9,'#d99886'],
 ['c17Tea','Feuilles de thé','Boissons',2,'#829271'],['c17Coffee','Café moulu','Boissons',3,'#8e6553'],['c17Cocoa','Cacao','Ingrédients de pâtisserie',4,'#895d50'],['sucre','Sucre','Ingrédients de pâtisserie',3,'#e8dfcb'],['c17Yeast','Levure','Ingrédients de pâtisserie',2,'#c2af9c'],
 ['c17Petfood','Croquettes','Produits pour animaux',4,'#b88964']
];
// id, name, category, ingredients (one unit per occurrence), preparation seconds, nourishment, utensil
const C17_RECIPES=[
 ['pancakes','Pancakes','Petits-déjeuners',['farine','lait','oeufs'],5,29,'pan'],
 ['crepes','Crêpes','Petits-déjeuners',['farine','lait','oeufs','beurre'],5,32,'pan'],
 ['eggs','Œufs brouillés','Petits-déjeuners',['oeufs','beurre'],4,24,'pan'],
 ['toast','Tartines','Petits-déjeuners',['pain','beurre'],3,20,'toast'],
 ['fruit','Salade de fruits','Petits-déjeuners',['pomme','fraise','c17Orange'],3,24,'cold'],
 ['garden','Soupe du jardin','Entrées',['carotte','patate'],5,32,'pot'],
 ['salad','Salade composée','Entrées',['salade','tomate','radis'],4,28,'cold'],
 ['tomato','Soupe de tomates','Entrées',['tomate','c17Herbs','c17Cream'],5,30,'pot'],
 ['vegtoast','Tartines aux légumes','Entrées',['pain','tomate','c17Cheese'],4,30,'toast'],
 ['veloute','Velouté hivernal','Entrées',['carotte','patate','c17Cream'],6,36,'pot'],
 ['gratin','Gratin de pommes de terre','Plats principaux',['patate','c17Cream','c17Cheese'],7,45,'oven'],
 ['pasta','Pâtes aux légumes','Plats principaux',['c17Pasta','tomate','carotte'],6,44,'pot'],
 ['rice','Riz aux légumes','Plats principaux',['c17Rice','carotte','c17Herbs'],6,42,'pot'],
 ['fish','Poisson grillé','Plats principaux',['c17Fish','c17Herbs','beurre'],6,47,'pan'],
 ['salmon','Saumon accompagné','Plats principaux',['c17Salmon','patate','salade'],7,52,'pan'],
 ['pizza','Pizza','Plats principaux',['farine','c17Yeast','tomate','c17Cheese'],7,50,'oven'],
 ['quiche','Quiche','Plats principaux',['farine','oeufs','c17Cream','c17Cheese'],7,48,'oven'],
 ['lasagna','Lasagnes','Plats principaux',['c17Pasta','tomate','c17Cheese','c17Cream'],8,55,'oven'],
 ['sandwich','Sandwich chaud','Plats principaux',['pain','c17Cheese','tomate'],4,35,'toast'],
 ['stew','Ragoût hivernal','Plats principaux',['patate','carotte','tomate','c17Herbs'],8,52,'pot'],
 ['cookies','Biscuits','Desserts',['farine','sucre','beurre','oeufs'],5,26,'oven'],
 ['chocolate','Gâteau au chocolat','Desserts',['farine','c17Cocoa','oeufs','sucre'],7,35,'oven'],
 ['strawberry','Tarte aux fraises','Desserts',['farine','fraise','beurre','sucre'],7,34,'oven'],
 ['apple','Tarte aux pommes','Desserts',['farine','pomme','beurre','sucre'],7,34,'oven'],
 ['custard','Crème dessert','Desserts',['lait','oeufs','sucre'],5,25,'pot'],
 ['hotchoc','Chocolat chaud','Boissons',['lait','c17Cocoa','sucre'],4,16,'drink'],
 ['tea','Thé','Boissons',['c17Tea'],3,9,'drink'],
 ['coffee','Café','Boissons',['c17Coffee'],3,10,'drink'],
 ['juice','Jus de fruits','Boissons',['c17Orange','pomme'],3,17,'cold'],
 ['hotmilk','Lait chaud','Boissons',['lait'],3,14,'drink']
];
const C17_QUALITY=['','Maison','Soigné','Excellent'];
const C17_UTENSILS={pan:'Poêle',pot:'Casserole',oven:'Four',toast:'Grille-pain',cold:'Planche et bol',drink:'Tasse et bouilloire'};
const C17_FURN=[
 ['modernFridge','Réfrigérateur moderne','fridge',38,3,2,'#b6c8cb'],
 ['kitchenOven','Four','stove',32,3,2,'#707a88'],
 ['cooktop','Plaques de cuisson','stove',24,2,1,'#657584'],
 ['microwave','Micro-ondes','appliance',22,2,1,'#a7aeb4'],
 ['coffeeMachine','Machine à café','appliance',24,2,1,'#815e59'],
 ['kettle','Bouilloire','appliance',12,1,1,'#a9c5c6'],
 ['toaster','Grille-pain','appliance',15,1,1,'#c6a37c'],
 ['mixer','Robot pâtissier','appliance',28,2,1,'#b37f92'],
 ['kitchenIsland','Îlot central','table',35,4,1,'#b8a594'],
 ['kitchenSink','Évier','appliance',25,2,1,'#93b4bb'],
 ['restaurantTable','Table de restaurant','table',22,3,0,'#996e62'],
 ['restaurantChair','Chaise de restaurant','chair',12,2,0,'#b38978'],
 ['restaurantCounter','Comptoir','table',30,3,1,'#a88a70'],
 ['pastryDisplay','Vitrine à pâtisseries','appliance',30,3,1,'#b5cad0'],
 ['kitchenShelf','Étagère de cuisine','shelf',18,2,0,'#a88a70'],
 ['romanticCake','Petit gâteau romantique','cake17',0,0,0,'#d98d9e']
];
const C17_STANDS=[['flowers','Stand de fleurs',['tulipe','roseJardin','roseGift','bouquet']],['pastry','Stand de pâtisseries',['biscuit','biscuitsMaison','gateau',...C17_RECIPES.filter(r=>r[2]==='Desserts').flatMap(r=>[1,2,3].map(q=>'c17_'+r[0]+'_'+q))]],['produce','Stand de fruits et légumes',['pomme','carotte','patate','fraise','salade','tomate','radis','c17Orange']],['craft','Boutique artisanale',['bois','pierre','plantes','cristaux']],['jewels','Boutique de bijoux',M18_JEWELS.flatMap(([kind])=>M18_METALS.flatMap(m=>M18_GEMS.map(g=>'j18_'+kind+'_'+m+'_'+g)))],['minerals','Stand de minerais',M18_RES.map(r=>r[0])],['workshop','Atelier d’artisanat',M18_BARS.map(r=>r[0])],['decor','Commerce de décorations',['bois','pierre','cristaux','m18Quartz','m18Amethyst',...M18_FURN.filter(r=>r[0]!=='enchantedCrystalDecor').map(r=>r[0])]]];
