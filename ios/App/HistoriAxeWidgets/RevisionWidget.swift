import SwiftUI
import WidgetKit

// H6 « À réviser » (petit, écran verrouillé) : le nombre d'événements dont la révision est due (répétition espacée, js/srs.js), et
// combien le deviennent demain. L'app envoie les échéances (js/widgetData.js) : le compte monte seul, à minuit, sans rouvrir l'app.
// Toucher ouvre l'écran des révisions.
struct RevisionEntry: TimelineEntry {
    let date: Date
    let due: Int
    let tomorrow: Int
    let hasData: Bool

    static func make(from file: StreakFile?, at date: Date) -> RevisionEntry {
        guard let file else { return RevisionEntry(date: date, due: 0, tomorrow: 0, hasData: false) }
        let due = file.revisionsDue(at: date)
        let cal = Calendar.current
        let dayAfter = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: date)) ?? date
        let tomorrow = max(0, file.revisionsDue(at: dayAfter) - due)
        return RevisionEntry(date: date, due: due, tomorrow: tomorrow, hasData: true)
    }

    static let sample = RevisionEntry(date: Date(), due: 14, tomorrow: 6, hasData: true)
}

struct RevisionProvider: TimelineProvider {
    func placeholder(in context: Context) -> RevisionEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (RevisionEntry) -> Void) {
        let file = StreakFile.load()
        completion(context.isPreview && file == nil ? .sample : RevisionEntry.make(from: file, at: Date()))
    }

    // Maintenant, à chaque échéance des sept prochains jours, et à minuit (le compte « demain » change).
    func getTimeline(in context: Context, completion: @escaping (Timeline<RevisionEntry>) -> Void) {
        let now = Date()
        let file = StreakFile.load()
        let horizon = now.addingTimeInterval(7 * 86400)
        let midnight = Calendar.current.startOfDay(for: now).addingTimeInterval(86400 + 1)
        var dates: Set<Date> = [now, midnight]
        for d in file?.revisionDates ?? [] where d > now && d <= horizon { dates.insert(d.addingTimeInterval(1)) }
        let sorted = dates.sorted()
        completion(Timeline(entries: sorted.map { RevisionEntry.make(from: file, at: $0) }, policy: .after(sorted.last ?? midnight)))
    }
}

struct RevisionWidget: Widget {
    let kind = "HistoriAxeRevision"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: RevisionProvider()) { entry in
            RevisionView(entry: entry)
        }
        .configurationDisplayName("À réviser")
        .description("Les événements à revoir aujourd'hui, pour ne rien oublier.")
        .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct RevisionView: View {
    @Environment(\.widgetFamily) private var family
    let entry: RevisionEntry

    var body: some View {
        content
            .widgetURL(URL(string: "historiaxe://widget/revision"))
            .axeContainerBackground(for: family)
    }

    private var label: String { entry.due <= 1 ? "événement à réviser" : "événements à réviser" }

    @ViewBuilder
    private var content: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 0) {
                    Image(systemName: "arrow.triangle.2.circlepath").font(.system(size: 12)).widgetAccentable()
                    Text("\(entry.due)").font(.system(size: 18, weight: .bold).monospacedDigit())
                }
            }
        case .accessoryInline:
            Text(entry.due > 0 ? "\(entry.due) \(label)" : "Rien à réviser")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 0) {
                Text("À réviser : \(entry.due)").font(.headline).widgetAccentable()
                Text(entry.tomorrow > 0 ? "+\(entry.tomorrow) demain" : "Rien de plus demain").font(.caption)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(alignment: .leading, spacing: 2) {
                Text("À réviser")
                    .font(.caption2.weight(.semibold))
                    .textCase(.uppercase)
                    .axeGold()
                if !entry.hasData {
                    Text("Ouvrez HistoriAxe").font(.footnote)
                } else {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Image(systemName: "arrow.triangle.2.circlepath")
                            .font(.title3)
                            .axeGold()
                        Text("\(entry.due)")
                            .font(.system(size: 34, weight: .bold, design: .rounded).monospacedDigit())
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                    }
                    Text(entry.due > 0 ? label : "Tout est à jour")
                        .font(.caption2)
                        .foregroundStyle(Color.white.opacity(0.75))
                    Spacer(minLength: 2)
                    if entry.tomorrow > 0 {
                        Text("+\(entry.tomorrow) demain")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color.white.opacity(0.6))
                    }
                }
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

#Preview("À réviser", as: .systemSmall) {
    RevisionWidget()
} timeline: {
    RevisionEntry.sample
}
