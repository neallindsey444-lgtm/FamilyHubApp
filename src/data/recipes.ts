// Kinly's built-in recipe book: what common family dinners need, for 4 people.
//
// Each entry is "Name | other names" followed by its ingredients as
// "Ingredient = amount". A leading * marks a cupboard staple (oil, spices…):
// it's listed on the meal but only bought if someone unticks it.
import type { Ingredient } from './types';

export const RECIPE_SERVES = 4;

export interface Recipe {
  title: string;
  /** Other names and spellings people use. */
  aliases: string[];
  ingredients: Ingredient[];
}

const BOOK: [string, string][] = [
  ['Spaghetti bolognese | spag bol, bolognese, spaghetti bolognaise, bolognaise, pasta bolognese', 'Beef mince = 500 g, Spaghetti = 400 g, Chopped tomatoes = 2 tins, Onions = 1, Carrots = 1, Garlic = 1 bulb, Tomato puree = 1 tube, Parmesan = 50 g, *Beef stock cubes, *Mixed herbs, *Olive oil'],
  ['Lasagne | lasagna, beef lasagne', 'Beef mince = 500 g, Lasagne sheets = 250 g, Chopped tomatoes = 2 tins, Onions = 1, Garlic = 1 bulb, Milk = 600 ml, Cheddar = 150 g, *Butter, *Plain flour, *Mixed herbs, *Olive oil'],
  ['Chilli con carne | chilli, chili, chili con carne, beef chilli', 'Beef mince = 500 g, Kidney beans = 1 tin, Chopped tomatoes = 1 tin, Onions = 1, Peppers = 1, Garlic = 1 bulb, Rice = 300 g, *Chilli powder, *Ground cumin, *Olive oil'],
  ["Cottage pie | cottage pie and veg", 'Beef mince = 500 g, Potatoes = 900 g, Onions = 1, Carrots = 2, Milk = 100 ml, Frozen peas = 300 g, *Beef stock cubes, *Worcestershire sauce, *Butter'],
  ["Shepherd's pie | shepards pie, sheperds pie", 'Lamb mince = 500 g, Potatoes = 900 g, Onions = 1, Carrots = 2, Milk = 100 ml, Frozen peas = 300 g, *Lamb stock cubes, *Worcestershire sauce, *Butter'],
  ['Meatballs and pasta | meatballs, spaghetti and meatballs, spaghetti meatballs, meatball pasta', 'Beef meatballs = 24, Spaghetti = 400 g, Chopped tomatoes = 2 tins, Onions = 1, Garlic = 1 bulb, Mozzarella = 125 g, *Mixed herbs, *Olive oil'],
  ['Burgers and chips | burgers, beef burgers, burger and chips, homemade burgers', 'Beef burgers = 4, Burger buns = 4, Oven chips = 800 g, Lettuce = 1, Tomatoes = 2, Cheese slices = 4, *Ketchup'],
  ['Beef stew | stew, beef casserole, stew and dumplings, beef stew and dumplings', 'Diced beef = 600 g, Potatoes = 600 g, Carrots = 4, Onions = 2, Celery = 1, Suet dumpling mix = 1 pack, *Beef stock cubes, *Plain flour'],
  ['Steak and chips | steak', 'Steaks = 4, Oven chips = 800 g, Mushrooms = 250 g, Tomatoes = 4, *Butter, *Black pepper'],
  ['Beef stroganoff | stroganoff', 'Beef strips = 500 g, Mushrooms = 300 g, Onions = 1, Soured cream = 200 ml, Rice = 300 g, *Paprika, *Beef stock cubes, *Butter'],
  ['Beef tacos | tacos, taco night', 'Beef mince = 500 g, Taco shells = 12, Lettuce = 1, Tomatoes = 3, Cheddar = 150 g, Soured cream = 150 ml, Salsa = 1 jar, *Taco seasoning'],
  ['Roast beef | roast beef dinner, beef roast', 'Beef joint = 1.2 kg, Potatoes = 1.2 kg, Carrots = 4, Broccoli = 1, Yorkshire puddings = 8, *Gravy granules, *Horseradish sauce, *Vegetable oil'],
  ['Roast chicken | chicken roast, roast chicken dinner, sunday roast, roast dinner', 'Whole chicken = 1, Potatoes = 1.2 kg, Carrots = 4, Broccoli = 1, Yorkshire puddings = 8, Stuffing mix = 1 pack, *Gravy granules, *Vegetable oil'],
  ['Roast lamb | lamb roast, roast lamb dinner', 'Leg of lamb = 1.5 kg, Potatoes = 1.2 kg, Carrots = 4, Green beans = 250 g, Rosemary = 1 pack, *Mint sauce, *Gravy granules, *Vegetable oil'],
  ['Roast pork | pork roast, roast pork dinner', 'Pork joint = 1.5 kg, Potatoes = 1.2 kg, Carrots = 4, Cabbage = 1, Apple sauce = 1 jar, *Gravy granules, *Vegetable oil'],
  ['Chicken curry | curry', 'Chicken breasts = 4, Onions = 2, Chopped tomatoes = 1 tin, Coconut milk = 1 tin, Garlic = 1 bulb, Ginger = 1, Rice = 300 g, Naan bread = 4, *Curry powder, *Vegetable oil'],
  ['Chicken tikka masala | tikka masala, chicken tikka', 'Chicken breasts = 4, Tikka masala sauce = 1 jar, Natural yoghurt = 150 g, Onions = 1, Rice = 300 g, Naan bread = 4, *Vegetable oil'],
  ['Chicken korma | korma', 'Chicken breasts = 4, Korma sauce = 1 jar, Onions = 1, Rice = 300 g, Naan bread = 4, *Vegetable oil'],
  ['Thai green curry | green curry, thai curry, thai green chicken curry', 'Chicken breasts = 4, Thai green curry paste = 1 jar, Coconut milk = 1 tin, Green beans = 200 g, Peppers = 1, Limes = 1, Rice = 300 g, *Fish sauce'],
  ['Chicken stir-fry | stir fry, chicken stir fry, chicken noodles', 'Chicken breasts = 4, Egg noodles = 300 g, Stir-fry vegetables = 600 g, Garlic = 1 bulb, Ginger = 1, *Soy sauce, *Vegetable oil'],
  ['Chicken fajitas | fajitas, fajita night', 'Chicken breasts = 4, Tortilla wraps = 8, Peppers = 2, Onions = 1, Cheddar = 150 g, Soured cream = 150 ml, Salsa = 1 jar, *Fajita seasoning, *Olive oil'],
  ['Chicken pie | chicken and mushroom pie, chicken pie and mash', 'Chicken breasts = 4, Puff pastry = 1 pack, Mushrooms = 250 g, Leeks = 1, Potatoes = 900 g, Milk = 300 ml, Eggs = 1, *Chicken stock cubes, *Plain flour, *Butter'],
  ['Chicken and rice | chicken rice, chicken and veg rice', 'Chicken breasts = 4, Rice = 300 g, Broccoli = 1, Peppers = 1, *Chicken stock cubes, *Olive oil'],
  ['Chicken nuggets and chips | nuggets and chips, chicken nuggets, nuggets', 'Chicken nuggets = 32, Oven chips = 800 g, Baked beans = 2 tins, *Ketchup'],
  ['Chicken kievs | kievs, chicken kiev, chicken kievs and mash', 'Chicken kievs = 4, Potatoes = 900 g, Broccoli = 1, Frozen peas = 300 g, *Butter'],
  ['Chicken Caesar salad | caesar salad, ceasar salad, chicken ceasar salad', 'Chicken breasts = 4, Romaine lettuce = 2, Caesar dressing = 1 bottle, Croutons = 1 pack, Parmesan = 50 g, *Olive oil'],
  ['Chicken pesto pasta | pesto pasta, chicken and pesto pasta', 'Chicken breasts = 3, Pasta = 400 g, Pesto = 1 jar, Cherry tomatoes = 250 g, Parmesan = 50 g, *Olive oil'],
  ['Toad in the hole | toad in hole', 'Pork sausages = 8, Eggs = 3, Milk = 300 ml, Potatoes = 900 g, Frozen peas = 300 g, *Plain flour, *Gravy granules, *Vegetable oil'],
  ['Sausage and mash | bangers and mash, sausages and mash, sausage mash', 'Pork sausages = 8, Potatoes = 1 kg, Onions = 2, Frozen peas = 300 g, Milk = 100 ml, *Gravy granules, *Butter'],
  ['Sausage casserole | sausage stew', 'Pork sausages = 8, Chopped tomatoes = 1 tin, Butter beans = 1 tin, Onions = 1, Peppers = 1, Carrots = 2, Potatoes = 800 g, *Paprika, *Chicken stock cubes'],
  ['Spaghetti carbonara | carbonara, pasta carbonara', 'Spaghetti = 400 g, Bacon = 200 g, Eggs = 4, Parmesan = 100 g, Garlic = 1 bulb, *Black pepper'],
  ['Gammon and chips | gammon, gammon egg and chips', 'Gammon steaks = 4, Oven chips = 800 g, Eggs = 4, Pineapple rings = 1 tin, Frozen peas = 300 g, *Vegetable oil'],
  ['Pulled pork | pulled pork rolls, pulled pork burgers', 'Pork shoulder = 1.5 kg, Brioche buns = 4, Coleslaw = 300 g, Barbecue sauce = 1 bottle, Corn on the cob = 4, *Paprika, *Brown sugar'],
  ['Sweet and sour chicken | sweet and sour', 'Chicken breasts = 4, Sweet and sour sauce = 1 jar, Peppers = 2, Pineapple chunks = 1 tin, Onions = 1, Rice = 300 g, *Vegetable oil'],
  ['Fish and chips | fish chips, fish and chip friday', 'Battered fish fillets = 4, Oven chips = 800 g, Mushy peas = 1 tin, Lemons = 1, *Vinegar'],
  ['Fish fingers and chips | fish fingers, fish fingers chips and beans', 'Fish fingers = 16, Oven chips = 800 g, Baked beans = 2 tins, *Ketchup'],
  ['Fish pie', 'Fish pie mix = 600 g, Potatoes = 1 kg, Milk = 500 ml, Leeks = 1, Cheddar = 100 g, Frozen peas = 300 g, *Butter, *Plain flour'],
  ['Salmon and vegetables | salmon, salmon and veg, baked salmon, salmon and potatoes', 'Salmon fillets = 4, New potatoes = 750 g, Broccoli = 1, Green beans = 200 g, Lemons = 1, *Olive oil'],
  ['Tuna pasta bake | tuna bake, tuna pasta', 'Tuna = 2 tins, Pasta = 400 g, Sweetcorn = 1 tin, Cheddar = 150 g, Milk = 600 ml, Onions = 1, *Butter, *Plain flour'],
  ['Prawn stir-fry | prawn stir fry, prawn noodles', 'King prawns = 350 g, Egg noodles = 300 g, Stir-fry vegetables = 600 g, Garlic = 1 bulb, Ginger = 1, *Soy sauce, *Vegetable oil'],
  ['Macaroni cheese | mac and cheese, mac n cheese, macaroni and cheese', 'Macaroni = 400 g, Cheddar = 250 g, Milk = 600 ml, *Butter, *Plain flour, *Mustard'],
  ['Tomato pasta | pasta, pasta and sauce, pasta with tomato sauce', 'Pasta = 400 g, Chopped tomatoes = 2 tins, Onions = 1, Garlic = 1 bulb, Parmesan = 50 g, *Mixed herbs, *Olive oil'],
  ['Pasta bake | cheesy pasta bake', 'Pasta = 400 g, Pasta bake sauce = 1 jar, Peppers = 1, Mozzarella = 125 g, Cheddar = 100 g'],
  ['Homemade pizza | pizza, pizza night', 'Pizza bases = 4, Pizza sauce = 1 jar, Mozzarella = 375 g, Ham = 1 pack, Peppers = 1, Mushrooms = 150 g'],
  ['Jacket potatoes | jacket potato, baked potatoes, baked potato, jacket potatoes with beans and cheese, jackets', 'Baking potatoes = 4, Baked beans = 2 tins, Cheddar = 200 g, Salad = 1 bag, *Butter'],
  ['Omelette | omelettes, cheese omelette, ham and cheese omelette', 'Eggs = 12, Cheddar = 150 g, Ham = 1 pack, Salad = 1 bag, *Butter'],
  ['Egg fried rice', 'Rice = 300 g, Eggs = 4, Frozen peas = 200 g, Spring onions = 1 bunch, *Soy sauce, *Vegetable oil'],
  ['Vegetable curry | veg curry, veggie curry', 'Cauliflower = 1, Sweet potatoes = 2, Chickpeas = 1 tin, Coconut milk = 1 tin, Onions = 1, Spinach = 200 g, Rice = 300 g, Naan bread = 4, *Curry powder, *Vegetable oil'],
  ['Vegetable lasagne | veg lasagne, veggie lasagne, vegetable lasagna', 'Lasagne sheets = 250 g, Courgettes = 2, Peppers = 2, Aubergines = 1, Chopped tomatoes = 2 tins, Milk = 600 ml, Cheddar = 150 g, *Butter, *Plain flour, *Olive oil'],
  ['Vegetarian chilli | veggie chilli, veg chilli, bean chilli', 'Kidney beans = 1 tin, Black beans = 1 tin, Chopped tomatoes = 2 tins, Sweet potatoes = 1, Peppers = 2, Onions = 1, Rice = 300 g, *Chilli powder, *Ground cumin, *Olive oil'],
  ['Vegetable stir-fry | veg stir fry, veggie stir fry', 'Stir-fry vegetables = 800 g, Egg noodles = 300 g, Cashew nuts = 100 g, Garlic = 1 bulb, Ginger = 1, *Soy sauce, *Vegetable oil'],
  ['Mushroom risotto | risotto', 'Risotto rice = 350 g, Mushrooms = 400 g, Onions = 1, Garlic = 1 bulb, Parmesan = 75 g, *Vegetable stock cubes, *Butter'],
  ['Halloumi wraps | halloumi, halloumi burgers', 'Halloumi = 450 g, Tortilla wraps = 8, Peppers = 2, Houmous = 200 g, Salad = 1 bag, *Olive oil'],
  ['Tomato soup | soup, soup and bread', 'Tomatoes = 1 kg, Onions = 1, Carrots = 1, Double cream = 100 ml, Crusty bread = 1 loaf, *Vegetable stock cubes, *Olive oil'],
  ['Full English breakfast | fry up, full english, breakfast for dinner', 'Pork sausages = 8, Bacon = 8 rashers, Eggs = 4, Baked beans = 2 tins, Mushrooms = 250 g, Tomatoes = 4, Bread = 1 loaf, *Vegetable oil'],
  ['Beans on toast | cheesy beans on toast', 'Baked beans = 2 tins, Bread = 1 loaf, Cheddar = 100 g, *Butter'],
  ['Christmas dinner | xmas dinner, turkey dinner, roast turkey', 'Turkey crown = 2 kg, Potatoes = 1.5 kg, Brussels sprouts = 500 g, Carrots = 4, Parsnips = 4, Pigs in blankets = 12, Stuffing mix = 1 pack, Cranberry sauce = 1 jar, *Gravy granules, *Vegetable oil'],
];

export const RECIPES: Recipe[] = BOOK.map(([names, ingredients]) => {
  const [title, others = ''] = names.split('|').map((s) => s.trim());
  return {
    title,
    aliases: others.split(',').map((s) => s.trim()).filter(Boolean),
    ingredients: ingredients.split(', ').map((line) => {
      const cupboard = line.startsWith('*');
      const [name, qty = ''] = line.replace('*', '').split(' = ');
      return { name, qty, have: cupboard, cupboard };
    }),
  };
});
