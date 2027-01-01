# Zenith City location references

The setting is [Gateway Tower Apartments, 600 West Superior Street](https://affordablehousingonline.com/housing-search/Minnesota/Duluth/Gateway-Tower-Apartments/10098691) in Duluth, Minnesota. The [renovation photograph](https://www.duluthnewstribune.com/news/after-months-of-work-renovated-gateway-tower-unveiled-in-full) shows the two wings, dark cores and alternating strips of cladding.

## Placement

Building footprints and street alignments © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. The reference area is [downtown Duluth](https://www.openstreetmap.org/#map=17/46.78061/-92.10602). The scenery uses rounded dimensions and simplified silhouettes.

| Landmark | Reference |
| --- | --- |
| Gateway Tower | [1129000065](https://www.openstreetmap.org/way/1129000065) |
| West Superior Street | [897423830](https://www.openstreetmap.org/way/897423830) |
| Opposite block | [1129000062](https://www.openstreetmap.org/way/1129000062) |
| Main library | [450026905](https://www.openstreetmap.org/way/450026905) |
| Harborview hotel | [310896784](https://www.openstreetmap.org/way/310896784) |
| Parking ramp | [167029783](https://www.openstreetmap.org/way/167029783) |
| Depot and train shed | [1245663010](https://www.openstreetmap.org/way/1245663010), [1245663009](https://www.openstreetmap.org/way/1245663009) |

## In-game scale

The photo-based street, tower and harbor come from the detailed city build in `street.py`, `tower.py` and `city.py`. The footprint references above are for comparison. The city compresses distances for visibility and play. The [Aerial Lift Bridge](https://en.wikipedia.org/wiki/Aerial_Lift_Bridge) is at game coordinates (62, 522). The Last Watch raises its original deck and navigation lights together. The interiors and quest are fictional.

## Signs

| Sign | What is known | What is made up |
| --- | --- | --- |
| Duluth Public Library | Slate grey porcelain steel, a leaning band of glass, a yellow circle under the overhang and the address 520 West Superior Street ([Perfect Duluth Day](https://www.perfectduluthday.com/2023/10/08/gunnar-birkerts-and-intuitive-synthesis-the-place-of-the-duluth-public-library-in-the-history-of-modern-architecture/), [Minnesota Digital Library](https://mndigital.org/node/379), [Duluth Reader](https://duluthreader.com/articles/2015/02/18/104325-the-duluth-public-library-modernist-masterpiece)) | Exterior channel letters and exterior wayfinding are approximate. The entrance and desk use the library mark linked below. |
| Street names, library symbol, snow route, parking | The usual forms of American road signs | Their places |
| Depot, Harborview | The buildings stand there | The letters on them |
| Shops, the hotel, painted walls | Nothing: no real business is shown | All of it |

## Two accessible interiors on Superior Street

The existing street and Gateway Tower stay in place. Only these two businesses have new interiors. The rooms are gameplay adaptations, with compressed depths, fixed open doors, accessible aisles and simplified fixtures. They are not measured surveys. The 12 playable lanes represent part of the center. The library combines period furnishings and current branding in a single reading room.

* [Incline Station Bowling Center](https://inclinestationbowling.com/about/), 601 W Superior St. The [lane view](https://bowlrx.sfo3.digitaloceanspaces.com/uploads/sites/291/2022/08/Inside-1-3.jpg) and [ball return](https://bowlrx.sfo3.digitaloceanspaces.com/uploads/sites/291/2022/08/inside-2-1.jpg) informed the teal masking units, paired monitors, maple lanes, ball racks and seating. The street facade is interpreted. The [center logo](https://bowlrx.sfo3.digitaloceanspaces.com/uploads/sites/291/2022/08/Incline-Station-website-logo-t.png) is stored as incline.png.
* [Duluth Public Library](https://www.duluthlibrary.org/hours-locations/), 520 W Superior St. The [reading area](https://images.perfectduluthday.com/2023/09/Duluth-Public-Library-2.jpg), [interior rendering](https://images.perfectduluthday.com/2023/09/Duluth-Library-Interior.jpg), and [architectural history](https://www.perfectduluthday.com/2023/10/08/gunnar-birkerts-and-intuitive-synthesis-the-place-of-the-duluth-public-library-in-the-history-of-modern-architecture/) informed the red shells, carpet, columns and strip lighting. The [library logo](https://www.duluthlibrary.org/media/10526/dpl-logo-new.jpg) is stored as library.jpg.
* Photos are references only. The two logo files come from the organizations and are not covered by the game's CC0 texture credits. Confirm rights before publication.

`client/venues.js` draws both rooms using the city's existing texture arrays. `shared/venues.js` supplies the server and clients with identical collision geometry. Keep both in sync when moving furniture. Run the Zenith tests to verify access and enemy routing.
