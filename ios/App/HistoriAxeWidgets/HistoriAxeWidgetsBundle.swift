import SwiftUI
import WidgetKit

// Les widgets d'HistoriAxe (extension WidgetKit, iOS 17 et suivants). Lot 1 : « Ce jour-là dans l'histoire » (H1).
// Lot 2 : « Série et Défi du jour » (H2, données de l'app par l'App Group) et « Citation du jour » (H4, données embarquées).
// Lot 3 : « Avant ou après ? » (H3, interactif), « Portrait du jour » (H5) et « À réviser » (H6), données de l'app.
@main
struct HistoriAxeWidgetsBundle: WidgetBundle {
    var body: some Widget {
        OnThisDayWidget()
        StreakWidget()
        CitationWidget()
        PairWidget()
        PortraitWidget()
        RevisionWidget()
    }
}
