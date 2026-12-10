# marktplaats-cleaner

Een Tampermonkey-script dat zoekresultaten met een link **Bezoek website** verbergt,
evenals topadvertenties en enkele oudere reclame-indelingen. Ook later geladen of
gewijzigde resultaten worden gecontroleerd.

## Installeren

1. Installeer [Tampermonkey](https://www.tampermonkey.net/).
2. Maak daarin een nieuw script en plak de inhoud van
   `marktplaats-cleaner.user.js` erin.
3. Sla het script op en vernieuw Marktplaats.

Het script herkent bedrijven aan de zichtbare website-link. Bedrijven zonder die
link zijn niet betrouwbaar te onderscheiden en kunnen dus zichtbaar blijven.
Een particuliere topadvertentie wordt ook verborgen.