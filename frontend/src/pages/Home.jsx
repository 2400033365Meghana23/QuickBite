import { Link } from 'react-router-dom';

function Home({
	restaurants,
	restaurantsLoading,
	restaurantsError,
	searchText,
	setSearchText,
	selectedCategory,
	setSelectedCategory,
}) {
	const categories = [
		{ name: 'All', emoji: '🍽️' },
		{ name: 'Biryani', emoji: '🍛' },
		{ name: 'Pizza', emoji: '🍕' },
		{ name: 'Burgers', emoji: '🍔' },
		{ name: 'Desserts', emoji: '🍰' },
	];

	return (
		<>
			<section className="hero">
				<div className="hero-content">
					<p className="tagline">GOOD FOOD, GOOD MOOD</p>

					<h2>Delicious Food Delivered To Your Happiness</h2>

					<p className="hero-description">
						Discover restaurants, explore menus and order your favorite food
						with QuickBite.
					</p>

					<div className="search-box">
						<input
							type="text"
							placeholder="Search for restaurants..."
							aria-label="Search for restaurants"
							value={searchText}
							onChange={(event) => setSearchText(event.target.value)}
						/>

						<Link
							to="/restaurants"
							className="view-btn"
						>
							Search
						</Link>
					</div>
				</div>

				<div className="hero-food">🍕</div>
			</section>

			<section className="categories" id="categories">
				<h2>Explore Categories</h2>

				<div className="category-list">
					{categories.map((category) => (
						<button
							className={`category-card ${
								selectedCategory === category.name ? 'active-category' : ''
							}`}
							key={category.name}
							onClick={() => setSelectedCategory(category.name)}
						>
							<span>{category.emoji}</span>
							<p>{category.name}</p>
						</button>
					))}
				</div>

				<div style={{ textAlign: 'center', marginTop: '20px' }}>
					<Link to="/menu" className="view-btn">
						Explore Food Menu
					</Link>
				</div>
			</section>

			<section className="restaurants">
				<h2>Popular Restaurants</h2>

				{restaurantsLoading ? (
					<p>Loading restaurants from database...</p>
				) : restaurantsError ? (
					<p className="no-results">{restaurantsError}</p>
				) : (
					<div className="restaurant-list">
						{restaurants.slice(0, 4).map((restaurant) => (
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
							</div>
						))}
					</div>
				)}

				<div style={{ textAlign: 'center', marginTop: '25px' }}>
					<Link to="/restaurants" className="view-btn">
						View All Restaurants
					</Link>
				</div>
			</section>
		</>
	);
}

export default Home;
