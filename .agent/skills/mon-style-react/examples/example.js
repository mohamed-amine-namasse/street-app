import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage.jsx";
import SearchBar from "./components/SearchBar.jsx";
import Badge from "./components/Badge.jsx";
import ListeProduits from "./components/ListeProduits.jsx";

export default function App() {
    const [recherche, setRecherche] = useState("");
    const [categorie, setCategorie] = useState("TOUTES");
    const [categories, setCategories] = useState([]);
    const [favoris, setFavoris] = useLocalStorage("catalogue-favoris", []);

    const toggleFavori = (id) => {
        setFavoris((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    return (
        <div className="px-4">
            <div className="flex items-center justify-between">
                <h1>Mon Catalogue Tailwind</h1>
                <Badge variant="success">{favoris.length} favori(s)</Badge>
            </div>

            <SearchBar
                recherche={recherche}
                onRechercheChange={setRecherche}
                onCategorieChange={setCategorie}
                categorie={categorie}
                categories={categories}
            />

            <ListeProduits
                recherche={recherche}
                categorie={categorie}
                favoris={favoris}
                onToggleFavori={toggleFavori}
                onCategoriesLoaded={setCategories}
            />
        </div>
    );
}
