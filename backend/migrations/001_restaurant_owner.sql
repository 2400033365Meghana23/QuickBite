ALTER TABLE restaurants
  ADD COLUMN owner_user_id INT NULL,
  ADD INDEX idx_restaurants_owner_user_id (owner_user_id),
  ADD CONSTRAINT fk_restaurants_owner_user
    FOREIGN KEY (owner_user_id)
    REFERENCES users (user_id)
    ON DELETE SET NULL;