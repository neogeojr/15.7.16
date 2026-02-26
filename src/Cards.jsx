import { useState, useEffect } from "react";
import axios from "axios";

const DECK_COUNT = 1;
const BASE_URL = `https://deckofcardsapi.com/api/deck`;

const Cards = () => {
  const [deckId, setDeckId] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [cardsDealt, setCardsDealt] = useState([]);

  // Extra States - Overkill ??
  const [isLoading, setIsLoading] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [error, setError] = useState(null);

  // Run only once: Get deck of cards on mount
  useEffect(() => {
    let ignore = false;

    async function getDeck() {
      setIsLoading(true);
      setError(null);

      try {
        const { data } = await axios.get(`${BASE_URL}/new/shuffle/`, {
          params: { deck_count: DECK_COUNT },
        });

        if (!ignore) {
          setDeckId(data.deck_id);
          setRemaining(data.remaining);
          setCardsDealt([]);
        }
      } catch (error) {
        if (!ignore) setError(error?.message ?? "Unknown error.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    getDeck();

    // Clean up
    return () => (ignore = true);
  }, []); // no dependcy - run only on mount

  // Draw one card by default - no option to change at this point
  async function cardDraw() {
    if (!deckId) return;
    if (isDrawing || isShuffling) return;

    if (remaining === 0) {
      alert("Error: no cards remaining!");
      return;
    }

    try {
      setIsDrawing(true);
      setError(null);

      const { data } = await axios.get(`${BASE_URL}/${deckId}/draw/`, {
        params: { count: 1 },
      });
      const card = data.cards[0];
      if (!card) throw new Error("No card returned from API");

      setCardsDealt((prev) => [
        ...prev,
        {
          // use another state to keep track of shuffles for ID usage?
          id: `${card.code}-${Date.now()}`,
          code: card.code,
          image: card.image,
          // value: card.value,
          // suit: card.suit,
        },
      ]);
      setRemaining(data.remaining);
    } catch (error) {
      setError(error?.message ?? "Failed to draw a card.");
    } finally {
      setIsDrawing(false);
    }
  }

  async function shuffleDeck() {
    if (!deckId) return;
    if (isShuffling) return;

    try {
      setIsShuffling(true);
      setError(null);

      setCardsDealt([]);

      const { data } = await axios.get(`${BASE_URL}/${deckId}/shuffle/`);
      setRemaining(data.remaining);
    } catch (error) {
      setError(error?.message ?? "Failed to shuffle deck.");
    } finally {
      setIsShuffling(false);
    }
  }

  if (isLoading) return <div>Loading....</div>;
  if (error)
    return (
      <div>
        Something went wrong! {error} <br />
        Please try again.
      </div>
    );

  const isDrawDisabled = !deckId || isDrawing || isShuffling;
  const isShuffleDisabled = !deckId || isShuffling;

  return (
    <div>
      <h1>Deck of Cards</h1>
      <h2>
        Deck Id: <span>{deckId}</span>
      </h2>
      <h3>
        Cards Remainging: <span>{remaining}</span>
      </h3>
      <button onClick={cardDraw} disabled={isDrawDisabled}>
        {isDrawing ? "Drawing...." : "Draw a card"}
      </button>

      <button onClick={shuffleDeck} disabled={isShuffleDisabled}>
        {isShuffling ? "Shuffling..." : "Shuffle Deck"}
      </button>

      <div className="card-pile">
        {cardsDealt.map((card, idx) => {
          const slots = 34;
          const slot = idx % slots; // sets the index back to the starting point
          const angle = slot * (360 / slots);
          // console.log(angle);

          return (
            <img
              key={card.id}
              className="card"
              src={card.image}
              alt={`${card.value} of ${card.suit}`}
              style={{
                "--angle": `${angle}deg`,
                zIndex: idx + 1, // newer cards appear ontop of older ones
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export default Cards;
