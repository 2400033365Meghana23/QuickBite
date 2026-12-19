
import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';

function Menu({
  foodItems,
  foodLoading,
  foodError,
  addToCart,
}) {
  const [searchParams] = useSearchParams();
  const restaurantId = searchParams.get('restaurant');

  const selectedRestaurantFoods = restaurantId
    ? foodItems.filter(
        (food) => String(food.restaurantId) === String(restaurantId)
      )
    : foodItems;

  const [searchText, setSearchText] = React.useState('');

  const filteredFoods = selectedRestaurantFoods.filter((food) =>
    food.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const restaurantName = selectedRestaurantFoods[0]?.restaurant;

  return (
    <section className="menu-section">
      <h2>Our Food Menu</h2>

      <p className="section-description">
        {restaurantId && restaurantName
          ? `Explore delicious food from ${restaurantName}.`
          : 'Choose your favorite food and add it to your cart.'}
      </p>

      <div className="search-box">
        <input
          type="text"
          placeholder="Search food items..."
          aria-label="Search food items"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>

      {restaurantId && (
        <p>
          <Link to="/restaurants">← Back to Restaurants</Link>
        </p>
      )}

      {foodLoading ? (
        <p>Loading food items from database...</p>
      ) : foodError ? (
        <p className="no-results">{foodError}</p>
      ) : filteredFoods.length === 0 ? (
        <p className="no-results">No food items found.</p>
      ) : (
        <div className="food-list">
          {filteredFoods.map((food) => (
            <div className="food-card" key={food.id}>
              <div className="food-emoji">{food.emoji}</div>

              <h3>{food.name}</h3>

              <p>{food.restaurant}</p>
              {food.description && <p>{food.description}</p>}

              <h4>₹{food.price}</h4>

              <button
                className="view-btn"
                onClick={() => addToCart(food)}
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: '25px' }}>
        <Link to="/cart" className="view-btn">
          Go to Cart
        </Link>
      </div>
    </section>
  );
}

export default Menu;
