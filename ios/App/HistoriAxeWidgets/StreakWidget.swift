import SwiftUI
import WidgetKit

// H2 « Série et Défi du jour » (petit, moyen, écran verrouillé) : la flamme de la série et le Défi du jour, avec le temps avant le prochain.
// Les données viennent de l'app (js/widgetData.js, via App/WidgetBridgePlugin.swift) ; le widget en déduit seul l'état du jour, même si
// l'app n'est pas rouverte. Toucher ouvre l'accueil ; dans le moyen, toucher le défi le lance.
enum StreakShared {
    static let appGroup = "group.com.historiaxe.app"   // à garder identique à WidgetBridgePlugin.appGroup
    static let dataFile = "widget-data.json"           // et à WidgetBridgePlugin.dataFile
    static let todayURL = URL(string: "historiaxe://widget/today")!
    static let dailyURL = URL(string: "historiaxe://widget/daily")!
}

struct StreakFile: Decodable {
    struct Streak: Decodable {
        let count: Int
        let current: Int
        let best: Int
        let lastPlayedDate: String?
        let restDays: [String]
    }

    struct Daily: Decodable {
        let seed: String?
        let done: Bool
        let score: Int?
    }

    // H3 « Avant ou après ? » : deux événements et leurs années.
    struct PairEvent: Decodable, Hashable {
        let title: String
        let year: Int

        // « 1789 », « 44 av. J.-C. »
        var yearLabel: String { year < 0 ? "\(-year) av. J.-C." : String(year) }
    }

    struct Pair: Decodable, Hashable {
        let a: PairEvent
        let b: PairEvent
    }

    struct Pairs: Decodable {
        let seed: String?
        let list: [Pair]
    }

    // H5 : la question « Qui est-ce ? » du jour (js/modes/whois.js) et sa réponse si elle est donnée.
    struct Portrait: Decodable {
        let seed: String
        let name: String
        let dates: String
        let options: [String]
        let image: String
        let answered: Bool
        let correct: Bool?
    }

    let v: Int
    let generatedAt: Double
    let streak: Streak
    let daily: Daily
    let pairs: Pairs?
    let portrait: Portrait?
    let revisions: [[Double]]?        // H6 : [[échéance en ms, nombre d'événements], …]

    // Le nombre de révisions dues à un instant, et celles qui le deviennent d'ici demain soir.
    func revisionsDue(at date: Date) -> Int {
        let ms = date.timeIntervalSince1970 * 1000
        return (revisions ?? []).reduce(0) { $0 + ($1.count == 2 && $1[0] <= ms ? Int($1[1]) : 0) }
    }

    // Les instants où le nombre de révisions dues augmente.
    var revisionDates: [Date] {
        (revisions ?? []).compactMap { $0.first.map { Date(timeIntervalSince1970: $0 / 1000) } }
    }

    static func load() -> StreakFile? {
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: StreakShared.appGroup),
              let data = try? Data(contentsOf: dir.appendingPathComponent(StreakShared.dataFile)) else { return nil }
        return try? JSONDecoder().decode(StreakFile.self, from: data)
    }

    // Pourquoi il n'y a pas de données (affiché par le widget, pour le diagnostic) : l'espace partagé manque, ou l'app n'a rien envoyé.
    static func missingReason() -> String {
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: StreakShared.appGroup) else {
            return "Espace partagé inaccessible"
        }
        let exists = FileManager.default.fileExists(atPath: dir.appendingPathComponent(StreakShared.dataFile).path)
        return exists ? "Données illisibles : ouvrez HistoriAxe" : "Ouvrez HistoriAxe (rien reçu)"
    }
}

// Les jours au format « 2026-11-19 » : celui de la série (date locale) et celui du Défi (frontière à 5 h UTC, js/dailyEngine.js).
enum StreakDays {
    static func key(_ date: Date, _ calendar: Calendar) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return String(c.year ?? 2000) + "-" + two(c.month ?? 1) + "-" + two(c.day ?? 1)
    }

    static func two(_ n: Int) -> String { n < 10 ? "0\(n)" : String(n) }

    static var utc: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC")!
        return c
    }

    static func localKey(_ date: Date) -> String { key(date, Calendar.current) }
    static func dailySeed(_ date: Date) -> String { key(date.addingTimeInterval(-5 * 3600), utc) }

    // Le prochain changement de Défi : 5 h UTC.
    static func nextDailyReset(after date: Date) -> Date {
        let shifted = date.addingTimeInterval(-5 * 3600)
        let startOfDay = utc.startOfDay(for: shifted)
        return startOfDay.addingTimeInterval(86400 + 5 * 3600)
    }

    static func date(_ key: String) -> Date? {
        let p = key.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        return Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }

    static func daysBetween(_ a: String, _ b: String) -> Int? {
        guard let da = date(a), let db = date(b) else { return nil }
        return Calendar.current.dateComponents([.day], from: da, to: db).day
    }
}

struct StreakEntry: TimelineEntry {
    enum Status {
        case playedToday      // la flamme est entretenue aujourd'hui
        case pending          // une partie aujourd'hui la prolonge
        case resting          // aujourd'hui est un jour de repos : la flamme tient sans jouer
        case inactive         // pas de série en cours
        case noData           // l'app n'a encore rien déposé
    }

    let date: Date
    let status: Status
    let count: Int
    let best: Int
    let dailyDone: Bool
    let dailyScore: Int?
    let nextReset: Date
    var note: String? = nil           // pourquoi il n'y a pas de données

    // La règle de getStreakCount (js/storage.js) : la flamme tient si l'on a joué hier, ou si tous les jours sautés sont des jours de repos.
    static func make(from file: StreakFile?, at date: Date) -> StreakEntry {
        let reset = StreakDays.nextDailyReset(after: date)
        guard let file else {
            return StreakEntry(date: date, status: .noData, count: 0, best: 0, dailyDone: false, dailyScore: nil, nextReset: reset,
                               note: StreakFile.missingReason())
        }
        let today = StreakDays.localKey(date)
        let s = file.streak
        var status = Status.inactive
        var count = 0
        if let last = s.lastPlayedDate, let diff = StreakDays.daysBetween(last, today), s.current > 0 {
            if diff <= 0 {
                status = .playedToday
                count = s.current
            } else {
                // Les jours sautés (sans aujourd'hui) doivent tous être des jours de repos.
                let skipped = (1..<max(diff, 1)).map { offset -> String in
                    StreakDays.localKey(Calendar.current.date(byAdding: .day, value: offset, to: StreakDays.date(last) ?? date) ?? date)
                }
                if skipped.allSatisfy({ s.restDays.contains($0) }) {
                    count = s.current
                    status = s.restDays.contains(today) ? .resting : .pending
                }
            }
        }
        let done = file.daily.done && file.daily.seed == StreakDays.dailySeed(date)
        return StreakEntry(date: date, status: status, count: count, best: s.best, dailyDone: done,
                           dailyScore: done ? file.daily.score : nil, nextReset: reset)
    }

    static let sample = StreakEntry(date: Date(), status: .pending, count: 12, best: 30, dailyDone: false, dailyScore: nil,
                                    nextReset: Date().addingTimeInterval(5 * 3600))

    var statusText: String {
        switch status {
        case .playedToday: return "Joué aujourd'hui"
        case .pending: return "Jouez aujourd'hui pour la garder"
        case .resting: return "Jour de repos"
        case .inactive: return "Une partie lance la série"
        case .noData: return note ?? "Ouvrez HistoriAxe"
        }
    }

    var dailyText: String {
        if dailyDone { return dailyScore.map { "Fait · \($0.formatted()) pts" } ?? "Fait" }
        return "À jouer"
    }
}

struct StreakProvider: TimelineProvider {
    func placeholder(in context: Context) -> StreakEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (StreakEntry) -> Void) {
        let file = StreakFile.load()
        completion(context.isPreview && file == nil ? .sample : StreakEntry.make(from: file, at: Date()))
    }

    // Maintenant, au prochain minuit local (le jour de la série change) et au prochain Défi (5 h UTC).
    func getTimeline(in context: Context, completion: @escaping (Timeline<StreakEntry>) -> Void) {
        let now = Date()
        let file = StreakFile.load()
        let midnight = Calendar.current.startOfDay(for: now).addingTimeInterval(86400)
        let reset = StreakDays.nextDailyReset(after: now)
        let dates = [now, midnight, reset].sorted()
        let entries = dates.map { StreakEntry.make(from: file, at: $0.addingTimeInterval($0 == now ? 0 : 1)) }
        completion(Timeline(entries: entries, policy: .after(dates.last ?? now.addingTimeInterval(3600))))
    }
}

struct StreakWidget: Widget {
    let kind = "HistoriAxeStreak"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: StreakProvider()) { entry in
            StreakView(entry: entry)
        }
        .configurationDisplayName("Série et Défi du jour")
        .description("Votre série de jours et le Défi du jour, avec le temps avant le prochain.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct StreakView: View {
    @Environment(\.widgetFamily) private var family
    let entry: StreakEntry

    var body: some View {
        content
            .widgetURL(family == .systemSmall && !entry.dailyDone ? StreakShared.dailyURL : StreakShared.todayURL)
            .axeContainerBackground(for: family)
    }

    private var flameOpacity: Double { entry.count > 0 ? 1 : 0.4 }

    @ViewBuilder
    private var content: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 0) {
                    Image(systemName: "flame.fill").font(.system(size: 14)).widgetAccentable()
                    Text("\(entry.count)").font(.system(size: 18, weight: .bold).monospacedDigit())
                }
            }
        case .accessoryInline:
            Text("🔥 \(entry.count) · Défi : \(entry.dailyDone ? "fait" : "à jouer")")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 0) {
                Text("Série : \(entry.count) jour\(entry.count > 1 ? "s" : "")")
                    .font(.headline)
                    .widgetAccentable()
                Text("Défi du jour : \(entry.dailyText.lowercased())").font(.caption).lineLimit(1)
                (Text("Prochain dans ") + Text(entry.nextReset, style: .timer)).font(.caption.monospacedDigit()).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        case .systemMedium:
            HStack(spacing: 14) {
                streakBlock
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                Link(destination: StreakShared.dailyURL) { dailyBlock }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            .foregroundStyle(.white)
        default:
            VStack(alignment: .leading, spacing: 2) {
                streakBlock
                Spacer(minLength: 2)
                HStack(spacing: 4) {
                    Image(systemName: entry.dailyDone ? "checkmark.circle.fill" : "calendar")
                        .font(.caption2)
                        .axeGold()
                    Text("Défi : \(entry.dailyDone ? "fait" : "à jouer")")
                        .font(.caption2.weight(.semibold))
                        .lineLimit(1)
                }
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private var streakBlock: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Série")
                .font(.caption2.weight(.semibold))
                .textCase(.uppercase)
                .axeGold()
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Image(systemName: "flame.fill")
                    .font(.title2)
                    .axeGold()
                    .opacity(flameOpacity)
                Text("\(entry.count)")
                    .font(.system(size: 34, weight: .bold, design: .rounded).monospacedDigit())
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
            }
            Text(entry.statusText)
                .font(.caption2)
                .foregroundStyle(Color.white.opacity(0.75))
                .lineLimit(2)
            if entry.best > entry.count {
                Text("Record : \(entry.best)")
                    .font(.caption2)
                    .foregroundStyle(Color.white.opacity(0.55))
            }
        }
    }

    private var dailyBlock: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text("Défi du jour")
                .font(.caption2.weight(.semibold))
                .textCase(.uppercase)
                .axeGold()
            HStack(spacing: 6) {
                Image(systemName: entry.dailyDone ? "checkmark.circle.fill" : "play.circle.fill")
                    .font(.title3)
                    .axeGold()
                Text(entry.dailyText)
                    .font(.headline)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            Spacer(minLength: 2)
            Text("Prochain défi dans")
                .font(.caption2)
                .foregroundStyle(Color.white.opacity(0.7))
            Text(entry.nextReset, style: .timer)
                .font(.callout.weight(.semibold).monospacedDigit())
        }
        .foregroundStyle(.white)
    }
}

#Preview("Série, petit", as: .systemSmall) {
    StreakWidget()
} timeline: {
    StreakEntry.sample
}

#Preview("Série, moyen", as: .systemMedium) {
    StreakWidget()
} timeline: {
    StreakEntry.sample
}
