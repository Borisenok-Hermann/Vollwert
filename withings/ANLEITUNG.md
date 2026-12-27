# Withings-Uhr mit Vitamika verbinden

Withings gibt Messwerte nur an einen eigenen kleinen Server heraus, nicht direkt an eine Web-App. Dieser Server ist `worker.js`. Er läuft kostenlos bei Cloudflare und speichert keine Messwerte. Am besten geht das am Computer.

## 1. Zwischenstation anlegen

1. Bei https://dash.cloudflare.com anmelden oder ein kostenloses Konto anlegen.
2. Links „Workers & Pages“ öffnen.
3. Einen neuen Worker anlegen, Name `vollwert`, und auf „Deploy“ klicken.
4. „Edit code“ öffnen.
5. Alles löschen und den ganzen Inhalt von `worker.js` einfügen.
6. Wieder auf „Deploy“ klicken.
7. Die Adresse des Workers öffnen. Dort steht „Fast fertig“ und darunter die Callback-Adresse.

## 2. Zugang bei Withings holen

1. https://developer.withings.com/dashboard/ öffnen und mit dem Withings-Konto anmelden.
2. Eine Anwendung anlegen („Create an application“), Art „Public API integration“.
3. Bei „Callback URL“ die Adresse aus Schritt 1 eintragen. Sie endet auf `/callback`.
4. Speichern. Withings zeigt jetzt „Client ID“ und „Client Secret“.

## 3. Beides verbinden

1. Bei Cloudflare den Worker öffnen, dann „Settings“ und „Variables and Secrets“.
2. `CLIENT_ID` als „Secret“ mit der Client ID anlegen.
3. `CLIENT_SECRET` als „Secret“ mit dem Client Secret anlegen.
4. Auf „Deploy“ klicken.

Das Client Secret gehört nur zu Cloudflare. Nie in dieses Repo, nie in einen Chat.

## 4. In Vitamika

1. Profil öffnen, dann „Withings-Uhr“.
2. Die Adresse des Workers eintragen.
3. Auf „Bei Withings anmelden“ tippen, zustimmen und den Code kopieren.
4. Den Code einfügen und auf „Verbinden“ tippen.

## Uhr in Vitamika einblenden

Die Withings-Uhr ist in der App ausgeblendet. Tippe im Profil ganz unten fünfmal schnell auf „Version“, dann erscheint der Eintrag „Withings-Uhr“. Wo sie schon eingerichtet ist, bleibt sie sichtbar.

## Zwischenstation aktualisieren

1. Bei Cloudflare den Worker öffnen und auf „Edit code“ klicken.
2. Alles löschen und den neuen Inhalt von `worker.js` einfügen.
3. Auf „Deploy“ klicken.

`CLIENT_ID` und `CLIENT_SECRET` bleiben dabei erhalten.
