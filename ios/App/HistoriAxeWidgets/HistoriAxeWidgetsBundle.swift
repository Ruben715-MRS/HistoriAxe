import SwiftUI
import WidgetKit

// Les widgets d'HistoriAxe (extension WidgetKit, iOS 17 et suivants). Lot 1 : « Ce jour-là dans l'histoire » (H1).
@main
struct HistoriAxeWidgetsBundle: WidgetBundle {
    var body: some Widget {
        OnThisDayWidget()
    }
}
