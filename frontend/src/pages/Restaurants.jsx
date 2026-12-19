
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRestaurantReviewsAPI } from '../services/api';

function RestaurantReviews({ restaurantId }) {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const result = await getRestaurantReviewsAPI(restaurantId);
        if (active) setReviews(result.reviews);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReviews();
    return () => { active = false; };
  }, [restaurantId]);

  if (loading) return <p>Loading reviews...</p>;
  if (error) return <p className="no-results">{error}</p>;
  if (reviews.length === 0) return <p>No reviews yet.</p>;

  return (
    <div className="restaurant-reviews">
      {reviews.map((review) => (
        <article key={review.review_id}>
          <strong>{review.customer_name} · {review.rating}/5</strong>
          {review.comment && <p>{review.comment}</p>}
          <small>{new Date(review.created_at).toLocaleDateString()}</small>
        </article>
      ))}
    </div>
  );
}

function Restaurants({
  restaurants,
  restaurantsLoading,
  restaurantsError,
  searchText,
  setSearchText,
  selectedCategory,
  setSelectedCategory,
}) {
  const [openReviewsId, setOpenReviewsId] = useState(null);
  const filteredRestaurants = restaurants.filter((restaurant) => {
    const matchesSearch =
      restaurant.name.toLowerCase().includes(searchText.toLowerCase()) ||
      restaurant.category.toLowerCase().includes(searchText.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
      restaurant.category.toLowerCase().includes(
        selectedCategory.toLowerCase()
      );

    return matchesSearch && matchesCategory;
  });

  return (
    <section className="restaurants">
      <h2>Explore Restaurants</h2>

      <p className="section-description">
        Discover restaurants and explore their delicious food menus.
      </p>

      <div className="search-box">
        <input
          type="text"
          placeholder="Search restaurants..."
          aria-label="Search restaurants"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>

      <div className="category-list">
        {['All', 'Biryani', 'Pizza', 'Burgers', 'Desserts'].map(
          (category) => (
            <button
              key={category}
              className={`category-card ${
                selectedCategory === category ? 'active-category' : ''
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          )
        )}
      </div>

      {restaurantsLoading ? (
        <p>Loading restaurants from database...</p>
      ) : restaurantsError ? (
        <p className="no-results">{restaurantsError}</p>
      ) : filteredRestaurants.length === 0 ? (
        <p className="no-results">No restaurants found.</p>
      ) : (
        <div className="restaurant-list">
          {filteredRestaurants.map((restaurant) => (
            <div className="restaurant-card" key={restaurant.id}>
              <div className="restaurant-emoji">
                {restaurant.emoji}
              </div>

              <h3>{restaurant.name}</h3>
              <p>{restaurant.category}</p>
              <p>
                {restaurant.reviewCount > 0
                  ? `${restaurant.averageRating} / 5 · ${restaurant.reviewCount} reviews`
                  : 'No reviews yet'}
              </p>
              <p>📍 {restaurant.address}</p>

              <Link
                to={`/menu?restaurant=${restaurant.id}`}
                className="view-btn"
              >
                View Menu
              </Link>
              <button
                className="review-toggle-btn"
                aria-expanded={openReviewsId === restaurant.id}
                aria-controls={`restaurant-reviews-${restaurant.id}`}
                onClick={() => setOpenReviewsId(
                  openReviewsId === restaurant.id ? null : restaurant.id
                )}
              >
                {openReviewsId === restaurant.id ? 'Hide Reviews' : 'Read Reviews'}
              </button>
              <div
                id={`restaurant-reviews-${restaurant.id}`}
                hidden={openReviewsId !== restaurant.id}
              >
                {openReviewsId === restaurant.id && (
                  <RestaurantReviews restaurantId={restaurant.id} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Restaurants;
