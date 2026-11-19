import AppIntents
import SwiftUI
import WidgetKit

// H3 « Avant ou après ? » (moyen, grand) : deux événements ; on touche celui qui est le plus ancien, la réponse s'affiche dans le widget,
// puis « Suivante ». Tout se joue sans ouvrir l'app (iOS 17). Les paires viennent de l'app (js/widgetData.js : 40 par jour, les mêmes
// pour toute la journée) ; la place et le score sont gardés ici, dans l'espace partagé, et repartent de zéro avec de nouvelles paires.
enum PairState {
    private static var store: UserDefaults { UserDefaults(suiteName: StreakShared.appGroup) ?? .standard }
    private static let seedKey = "pairs.seed", indexKey = "pairs.index", choiceKey = "pairs.choice", rightKey = "pairs.right", totalKey = "pairs.total"

    struct Snapshot {
        let index: Int
        let choice: Int?      // 0 = a, 1 = b ; nil tant que la paire n'a pas de réponse
        let right: Int
        let total: Int
    }

    // L'état pour la liste de paires `seed` : remis à zéro si la liste a changé.
    static func snapshot(seed: String?) -> Snapshot {
        let d = store
        guard d.string(forKey: seedKey) == (seed ?? "") else { return Snapshot(index: 0, choice: nil, right: 0, total: 0) }
        let choice = d.object(forKey: choiceKey) as? Int
        return Snapshot(index: d.integer(forKey: indexKey), choice: (choice ?? -1) < 0 ? nil : choice,
                        right: d.integer(forKey: rightKey), total: d.integer(forKey: totalKey))
    }

    private static func save(seed: String?, _ s: Snapshot) {
        let d = store
        d.set(seed ?? "", forKey: seedKey)
        d.set(s.index, forKey: indexKey)
        d.set(s.choice ?? -1, forKey: choiceKey)
        d.set(s.right, forKey: rightKey)
        d.set(s.total, forKey: totalKey)
    }

    // Vrai si `choice` désigne l'événement le plus ancien de la paire.
    static func isRight(_ pair: StreakFile.Pair, choice: Int) -> Bool {
        choice == 0 ? pair.a.year < pair.b.year : pair.b.year < pair.a.year
    }

    static func answer(_ choice: Int) {
        guard let file = StreakFile.load(), let pairs = file.pairs else { return }
        let s = snapshot(seed: pairs.seed)
        guard s.choice == nil, s.index < pairs.list.count else { return }
        let right = isRight(pairs.list[s.index], choice: choice)
        save(seed: pairs.seed, Snapshot(index: s.index, choice: choice, right: s.right + (right ? 1 : 0), total: s.total + 1))
    }

    static func next() {
        guard let file = StreakFile.load(), let pairs = file.pairs else { return }
        let s = snapshot(seed: pairs.seed)
        save(seed: pairs.seed, Snapshot(index: s.index + 1, choice: nil, right: s.right, total: s.total))
    }
}

struct PickPairIntent: AppIntent {
    static var title: LocalizedStringResource = "Répondre"
    static var description = IntentDescription("Choisit l'événement le plus ancien de la paire.")
    static var isDiscoverable: Bool = false

    @Parameter(title: "Choix")
    var choice: Int

    init() {}

    init(choice: Int) {
        self.choice = choice
    }

    func perform() async throws -> some IntentResult {
        PairState.answer(choice)
        return .result()
    }
}

struct NextPairIntent: AppIntent {
    static var title: LocalizedStringResource = "Paire suivante"
    static var description = IntentDescription("Passe à la paire suivante.")
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        PairState.next()
        return .result()
    }
}

struct PairEntry: TimelineEntry {
    let date: Date
    let pair: StreakFile.Pair?
    let index: Int
    let count: Int
    let choice: Int?
    let right: Int
    let total: Int
    let hasData: Bool

    static func make(at date: Date) -> PairEntry {
        guard let file = StreakFile.load(), let pairs = file.pairs, !pairs.list.isEmpty else {
            return PairEntry(date: date, pair: nil, index: 0, count: 0, choice: nil, right: 0, total: 0, hasData: false)
        }
        let s = PairState.snapshot(seed: pairs.seed)
        let pair = s.index < pairs.list.count ? pairs.list[s.index] : nil
        return PairEntry(date: date, pair: pair, index: s.index, count: pairs.list.count, choice: s.choice, right: s.right, total: s.total, hasData: true)
    }

    static let sample = PairEntry(
        date: Date(),
        pair: StreakFile.Pair(a: StreakFile.PairEvent(title: "Prise de la Bastille", year: 1789),
                              b: StreakFile.PairEvent(title: "Indépendance des États-Unis", year: 1776)),
        index: 3, count: 40, choice: nil, right: 2, total: 3, hasData: true)
}

struct PairProvider: TimelineProvider {
    func placeholder(in context: Context) -> PairEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (PairEntry) -> Void) {
        let entry = PairEntry.make(at: Date())
        completion(entry.hasData ? entry : .sample)
    }

    // Rien ne change avec l'heure : le widget est redessiné après chaque réponse (les boutons) et à chaque envoi de l'app.
    func getTimeline(in context: Context, completion: @escaping (Timeline<PairEntry>) -> Void) {
        completion(Timeline(entries: [PairEntry.make(at: Date())], policy: .never))
    }
}

struct PairWidget: Widget {
    let kind = "HistoriAxePair"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PairProvider()) { entry in
            PairView(entry: entry)
        }
        .configurationDisplayName("Avant ou après ?")
        .description("Deux événements : touchez le plus ancien, sans ouvrir l'app.")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct PairView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PairEntry

    var body: some View {
        content
            .widgetURL(StreakShared.todayURL)
            .axeContainerBackground(for: family)
    }

    private var large: Bool { family == .systemLarge }

    @ViewBuilder
    private var content: some View {
        VStack(alignment: .leading, spacing: large ? 10 : 5) {
            header
            if !entry.hasData {
                Text("Ouvrez HistoriAxe une fois pour recevoir les paires du jour.")
                    .font(.footnote)
            } else if let pair = entry.pair {
                Text("Lequel est le plus ancien ?")
                    .font(large ? .headline : .caption.weight(.semibold))
                choiceRow(pair.a, side: 0, pair: pair)
                choiceRow(pair.b, side: 1, pair: pair)
                if large, let choice = entry.choice {
                    Text(PairState.isRight(pair, choice: choice) ? "Bien vu !" : "Raté : l'autre était plus ancien.")
                        .font(.callout.weight(.semibold))
                        .axeGold()
                }
            } else {
                Text("Les \(entry.count) paires du jour sont faites : \(entry.right) bonnes réponses. De nouvelles paires arrivent demain, à l'ouverture d'HistoriAxe.")
                    .font(.footnote)
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var header: some View {
        HStack(alignment: .center, spacing: 6) {
            Text("Avant ou après ?")
                .font(.caption2.weight(.semibold))
                .textCase(.uppercase)
                .axeGold()
            if entry.total > 0 {
                Text("\(entry.right)/\(entry.total)")
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(Color.white.opacity(0.7))
            }
            Spacer(minLength: 2)
            if entry.choice != nil {
                Button(intent: NextPairIntent()) {
                    HStack(spacing: 2) {
                        Text("Suivante")
                        Image(systemName: "chevron.forward")
                    }
                    .font(.caption.weight(.semibold))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Capsule().fill(Color.axeGold.opacity(0.25)))
                }
                .buttonStyle(.plain)
                .axeGold()
            }
        }
    }

    // Un événement : un bouton tant qu'on n'a pas répondu, puis son année, en or pour le plus ancien.
    @ViewBuilder
    private func choiceRow(_ event: StreakFile.PairEvent, side: Int, pair: StreakFile.Pair) -> some View {
        let older = PairState.isRight(pair, choice: side)
        if let choice = entry.choice {
            HStack(spacing: 8) {
                Image(systemName: older ? "checkmark.circle.fill" : (choice == side ? "xmark.circle.fill" : "circle"))
                    .font(large ? .body : .caption)
                    .foregroundStyle(older ? Color.axeGold : Color.white.opacity(0.5))
                    .widgetAccentable(older)
                Text(event.title)
                    .font(large ? .callout : .caption)
                    .lineLimit(2)
                    .minimumScaleFactor(0.85)
                Spacer(minLength: 4)
                Text(event.yearLabel)
                    .font((large ? Font.callout : Font.caption).weight(.bold).monospacedDigit())
                    .foregroundStyle(older ? Color.axeGold : Color.white.opacity(0.8))
            }
            .padding(.vertical, large ? 8 : 4)
            .padding(.horizontal, 8)
            .background(RoundedRectangle(cornerRadius: 8).fill(Color.white.opacity(choice == side ? 0.14 : 0.06)))
        } else {
            Button(intent: PickPairIntent(choice: side)) {
                HStack {
                    Text(event.title)
                        .font(large ? .callout.weight(.semibold) : .caption.weight(.semibold))
                        .lineLimit(2)
                        .minimumScaleFactor(0.85)
                        .multilineTextAlignment(.leading)
                    Spacer(minLength: 0)
                }
                .padding(.vertical, large ? 8 : 4)
                .padding(.horizontal, 8)
                .frame(maxWidth: .infinity)
                .background(RoundedRectangle(cornerRadius: 8).fill(Color.white.opacity(0.12)))
            }
            .buttonStyle(.plain)
        }
    }
}

#Preview("Avant ou après, moyen", as: .systemMedium) {
    PairWidget()
} timeline: {
    PairEntry.sample
}

#Preview("Avant ou après, grand", as: .systemLarge) {
    PairWidget()
} timeline: {
    PairEntry.sample
}
