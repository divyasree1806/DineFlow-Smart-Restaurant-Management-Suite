import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import HeroSection from "../components/HeroSection.jsx";
import CategoryGrid from "../components/CategoryGrid.jsx";
import FeaturedDishes from "../components/FeaturedDishes.jsx";
import AboutSection from "../components/AboutSection.jsx";
import ExperienceBanner from "../components/ExperienceBanner.jsx";
import ReviewsSection from "../components/ReviewsSection.jsx";
import ContactSection from "../components/ContactSection.jsx";

function HomePage() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 80);
      }
    }
  }, [location.hash]);

  return (
    <main>
      <HeroSection />
      <CategoryGrid />
      <FeaturedDishes />
      <AboutSection />
      <ExperienceBanner />
      <ReviewsSection />
      <ContactSection />
    </main>
  );
}

export default HomePage;
