ALTER TABLE reviews
  ADD COLUMN order_id INT NULL AFTER restaurant_id,
  ADD UNIQUE INDEX uq_reviews_order_id (order_id),
  ADD CONSTRAINT fk_reviews_order
    FOREIGN KEY (order_id)
    REFERENCES orders (order_id)
    ON DELETE SET NULL;