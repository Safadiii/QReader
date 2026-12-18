-- Local pilot. Apply before starting the updated API.
CREATE TABLE IF NOT EXISTS loyalty_books (
  store_id uuid PRIMARY KEY REFERENCES stores(id),
  data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS loyalty_opening_stamps (
  card_id uuid PRIMARY KEY REFERENCES loyalty_cards(id),
  amount integer NOT NULL
);
