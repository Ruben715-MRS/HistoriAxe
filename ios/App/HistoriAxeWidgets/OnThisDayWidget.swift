import AppIntents
import SwiftUI
import WidgetKit

// H1 « Ce jour-là dans l'histoire » : petit, moyen, grand (écran d'accueil, mode En veille) et écran verrouillé (une ligne, rectangle).
// Toucher le widget ouvre l'écran « Ce jour-là » de l'app (historiaxe://widget/onthisday, voir js/widgetLinks.js).
struct OnThisDayWidget: Widget {
    let kind = "HistoriAxeOnThisDay"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: OnThisDayProvider()) { entry in
            OnThisDayView(entry: entry)
        }
        .configurationDisplayName("Ce jour-là")
        .description("Les grands faits qui se sont produits un jour comme aujourd'hui.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryRectangular])
    }
}

// Le bouton ▸ : passe à l'événement suivant du jour, sans ouvrir l'app.
struct NextOnThisDayIntent: AppIntent {
    static var title: LocalizedStringResource = "Événement suivant"
    static var description = IntentDescription("Affiche un autre fait du même jour.")
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        OnThisDayCursor.advance()
        return .result()
    }
}

private let onThisDayURL = URL(string: "historiaxe://widget/onthisday")!

struct OnThisDayView: View {
    @Environment(\.widgetFamily) private var family
    let entry: OnThisDayEntry

    var body: some View {
        content
            .widgetURL(onThisDayURL)
            .axeContainerBackground(for: family)
    }

    @ViewBuilder
    private var content: some View {
        if let main = entry.main {
            switch family {
            case .systemMedium: OnThisDayMedium(entry: entry, main: main)
            case .systemLarge: OnThisDayLarge(entry: entry)
            case .accessoryInline: Text("\(main.yearLabel) · \(main.titre)")
            case .accessoryRectangular: OnThisDayRectangular(main: main)
            default: OnThisDaySmall(entry: entry, main: main)
            }
        } else {
            Text("Ce jour-là : ouvrez HistoriAxe")
                .font(.footnote)
                .foregroundStyle(.white)
        }
    }
}

// L'en-tête « Ce jour-là » et, s'il y a plusieurs faits, le bouton ▸.
private struct OnThisDayHeader: View {
    let title: String
    let showsNext: Bool

    var body: some View {
        HStack(spacing: 4) {
            Text(title)
                .font(.caption2.weight(.semibold))
                .textCase(.uppercase)
                .axeGold()
                .lineLimit(1)
            Spacer(minLength: 2)
            if showsNext {
                Button(intent: NextOnThisDayIntent()) {
                    Image(systemName: "chevron.forward.circle.fill")
                        .font(.body)
                        .axeGold()
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Événement suivant")
            }
        }
    }
}

// --- Petit ----------------------------------------------------------------------------------------------------------------------------------
struct OnThisDaySmall: View {
    let entry: OnThisDayEntry
    let main: OnThisDayEvent

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            OnThisDayHeader(title: "Ce jour-là", showsNext: entry.events.count > 1)
            Text(main.yearLabel)
                .font(.system(size: 28, weight: .bold, design: .serif))
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .axeGold()
            Text(main.titre)
                .font(.subheadline.weight(.semibold))
                .lineLimit(3)
                .minimumScaleFactor(0.8)
            Spacer(minLength: 0)
            if let ago = main.agoLabel(at: entry.date) {
                Text(ago)
                    .font(.caption2)
                    .foregroundStyle(Color.white.opacity(0.7))
            }
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// --- Moyen ----------------------------------------------------------------------------------------------------------------------------------
struct OnThisDayMedium: View {
    let entry: OnThisDayEntry
    let main: OnThisDayEvent

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            OnThisDayHeader(title: "Ce jour-là · \(OnThisDayStore.dayLabel(for: entry.date))", showsNext: entry.events.count > 1)
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text(main.yearLabel)
                    .font(.system(size: 22, weight: .bold, design: .serif))
                    .axeGold()
                    .lineLimit(1)
                    .fixedSize()
                Text(main.titre)
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(2)
                    .minimumScaleFactor(0.85)
            }
            Text(main.explication)
                .font(.caption)
                .foregroundStyle(Color.white.opacity(0.8))
                .lineLimit(2)
            Spacer(minLength: 0)
            if let also = entry.also {
                Text("Aussi : \(also.yearLabel) · \(also.titre)")
                    .font(.caption2)
                    .foregroundStyle(Color.white.opacity(0.65))
                    .lineLimit(1)
            }
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// --- Grand : tous les faits du jour, sur une frise ------------------------------------------------------------------------------------------
struct OnThisDayLarge: View {
    let entry: OnThisDayEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            OnThisDayHeader(title: "Ce jour-là · \(OnThisDayStore.dayLabel(for: entry.date))", showsNext: false)
            ForEach(Array(entry.events.prefix(5).enumerated()), id: \.offset) { _, event in
                HStack(alignment: .top, spacing: 10) {
                    Text(event.yearLabel)
                        .font(.system(size: 15, weight: .bold, design: .serif))
                        .axeGold()
                        .frame(width: 62, alignment: .trailing)
                        .lineLimit(1)
                        .minimumScaleFactor(0.6)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(event.titre)
                            .font(.footnote.weight(.semibold))
                            .lineLimit(2)
                        Text(event.explication)
                            .font(.caption2)
                            .foregroundStyle(Color.white.opacity(0.75))
                            .lineLimit(event.isPhare ? 3 : 2)
                    }
                    .padding(.leading, 10)
                    .overlay(alignment: .leading) {
                        // le trait de la frise, plein pour le fait phare
                        Rectangle()
                            .fill(Color.axeGold.opacity(event.isPhare ? 1 : 0.4))
                            .frame(width: 2)
                    }
                }
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// --- Écran verrouillé -----------------------------------------------------------------------------------------------------------------------
struct OnThisDayRectangular: View {
    let main: OnThisDayEvent

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Ce jour-là · \(main.yearLabel)")
                .font(.headline)
                .widgetAccentable()
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            Text(main.titre)
                .font(.caption)
                .lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

#Preview("Petit", as: .systemSmall) {
    OnThisDayWidget()
} timeline: {
    OnThisDayEntry.sample
}

#Preview("Moyen", as: .systemMedium) {
    OnThisDayWidget()
} timeline: {
    OnThisDayEntry.sample
}

#Preview("Grand", as: .systemLarge) {
    OnThisDayWidget()
} timeline: {
    OnThisDayEntry.sample
}
