# buck·me – wspólny budżet

Aplikacja Next.js do wspólnego planowania pieniędzy we dwoje.

## Co jest w środku

- **Pulpit** – dochody obu osób i suma, pasek „gdzie idą pieniądze”, ile każdy dokłada do wspólnego (proporcjonalnie do dochodu) i ile zostaje mu na swoje, checklista płatności, najbliższe okazje, cele, najważniejsze porady.
- **Wydatki** – własne sekcje (kategorie) z kafelkami kosztów. Każdy kafelek ma kwotę, częstotliwość (miesięczny / kwartalny / półroczny / roczny), dzień płatności i właściciela (wspólny albo własny wydatek jednej osoby). Kliknięcie kafelka = opłacone w wybranym miesiącu.
- **Okazje** – urodziny, święta (Wielkanoc liczona automatycznie), rocznice, jednorazowe wydarzenia. Każda okazja ma budżet, a aplikacja liczy, ile odłożyć w każdym miesiącu **pod konkretną datę** – im bliżej, tym więcej. Wykres planu na 12 miesięcy.
- **Cele** – mieszkanie, wakacje, poduszka itd. Gotówka + inwestycje przypisane do celu, termin, wymagana wpłata vs. planowana, przewidywana data osiągnięcia.
- **Kalendarz** – siatka miesiąca + checklista. Zaznaczenie w checkliście zaznacza kafelek i odwrotnie.
- **Porady** – propozycje zmian liczone z Waszych liczb (deficyt, zaległe płatności, 50/30/20, poduszka, koszty nieregularne, skoki na okazje, cele zagrożone terminem, podział wolnych środków, subskrypcje), plan stałych przelewów po wypłacie.
- **Ustawienia** – imiona i kolory osób, eksport / import JSON, dane przykładowe, start od zera.

Dane zapisują się w `localStorage` przeglądarki.

## Uruchomienie

```bash
npm install
npm run dev
```

Struktura: `src/lib` (typy, obliczenia, porady, store), `src/components` (zakładki), `src/app/page.tsx` (nawigacja).
