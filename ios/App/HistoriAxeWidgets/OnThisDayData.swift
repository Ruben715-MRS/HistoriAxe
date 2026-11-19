import Foundation
import WidgetKit

// Les données de « Ce jour-là dans l'histoire » : le fichier de l'app (assets/onthisday/fr.json), embarqué tel quel dans le widget
// (le projet Xcode y renvoie, sans copie dans le dépôt) : le widget fonctionne même si l'app n'a jamais été ouverte.
// Les règles sont celles de js/onThisDayCore.js : l'événement phare d'abord, puis du plus ancien au plus récent.
struct OnThisDayEvent: Decodable, Hashable {
    let annee: Int                  // négatif = avant J.-C.
    let style: String               // « gregorien » ou « julien »
    let titre: String
    let explication: String
    let phare: Bool?

    var isPhare: Bool { phare == true }
    var isJulian: Bool { style == "julien" }

    // « 1789 », « 44 av. J.-C. » (OnThisDayCore.yearLabel)
    var yearLabel: String { annee < 0 ? "\(-annee) av. J.-C." : String(annee) }

    // « il y a 49 ans » ; rien avant notre ère (OnThisDayCore.yearsAgo)
    func agoLabel(at date: Date) -> String? {
        guard annee > 0 else { return nil }
        let years = Calendar.current.component(.year, from: date) - annee
        if years <= 0 { return "cette année" }
        return years == 1 ? "il y a 1 an" : "il y a \(years) ans"
    }
}

enum OnThisDayStore {
    private struct File: Decodable {
        let days: [String: [OnThisDayEvent]]
    }

    private static var cache: [String: [OnThisDayEvent]]?

    private static var days: [String: [OnThisDayEvent]] {
        if let cache { return cache }
        guard let url = Bundle.main.url(forResource: "fr", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let file = try? JSONDecoder().decode(File.self, from: data) else { return [:] }
        cache = file.days
        return file.days
    }

    // « 11-19 »
    static func key(for date: Date) -> String {
        let c = Calendar.current.dateComponents([.month, .day], from: date)
        func two(_ n: Int) -> String { n < 10 ? "0\(n)" : String(n) }
        return two(c.month ?? 1) + "-" + two(c.day ?? 1)
    }

    static func events(for date: Date) -> [OnThisDayEvent] {
        (days[key(for: date)] ?? []).sorted { a, b in
            if a.isPhare != b.isPhare { return a.isPhare }
            return a.annee < b.annee
        }
    }

    static let monthNames = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

    // « 19 novembre »
    static func dayLabel(for date: Date) -> String {
        let c = Calendar.current.dateComponents([.month, .day], from: date)
        let month = monthNames[max(0, min(11, (c.month ?? 1) - 1))]
        return "\(c.day ?? 1) \(month)"
    }
}

// Le bouton ▸ du widget fait défiler les événements du jour : le rang choisi est gardé ici (dans l'extension), et remis à zéro chaque jour.
enum OnThisDayCursor {
    private static let offsetKey = "onThisDay.offset"
    private static let dayKey = "onThisDay.day"

    static func offset(for date: Date) -> Int {
        let d = UserDefaults.standard
        return d.string(forKey: dayKey) == OnThisDayStore.key(for: date) ? d.integer(forKey: offsetKey) : 0
    }

    static func advance(at date: Date = Date()) {
        let d = UserDefaults.standard
        let next = offset(for: date) + 1
        d.set(OnThisDayStore.key(for: date), forKey: dayKey)
        d.set(next, forKey: offsetKey)
    }
}

struct OnThisDayEntry: TimelineEntry {
    let date: Date
    let events: [OnThisDayEvent]     // phare d'abord, puis chronologique
    let featured: Int                // l'événement mis en avant (bouton ▸)
    let slot: Int                    // le créneau de quatre heures : fait tourner la ligne « Aussi ce jour-là »

    var main: OnThisDayEvent? { events.isEmpty ? nil : events[featured % events.count] }

    // Un autre événement du jour que celui mis en avant, différent selon le créneau.
    var also: OnThisDayEvent? {
        guard events.count > 1 else { return nil }
        let others = events.indices.filter { $0 != featured % events.count }
        return events[others[slot % others.count]]
    }

    static func make(at date: Date) -> OnThisDayEntry {
        let hour = Calendar.current.component(.hour, from: date)
        return OnThisDayEntry(date: date, events: OnThisDayStore.events(for: date), featured: OnThisDayCursor.offset(for: date), slot: hour / 4)
    }

    static let sample = OnThisDayEntry(
        date: Date(),
        events: [
            OnThisDayEvent(annee: 1977, style: "gregorien", titre: "Visite de Sadate à Jérusalem",
                           explication: "Anouar el-Sadate se rend à Jérusalem : c'est le premier chef d'État arabe à visiter Israël.", phare: true),
            OnThisDayEvent(annee: 1863, style: "gregorien", titre: "Discours de Gettysburg",
                           explication: "Abraham Lincoln prononce un bref discours qui redéfinit le sens de la guerre de Sécession.", phare: nil),
            OnThisDayEvent(annee: 1985, style: "gregorien", titre: "Ouverture du sommet de Genève",
                           explication: "À Genève, Ronald Reagan et Mikhaïl Gorbatchev se rencontrent pour la première fois.", phare: nil)
        ],
        featured: 0, slot: 0
    )
}

struct OnThisDayProvider: TimelineProvider {
    func placeholder(in context: Context) -> OnThisDayEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (OnThisDayEntry) -> Void) {
        let entry = OnThisDayEntry.make(at: Date())
        completion(entry.events.isEmpty ? .sample : entry)
    }

    // Une entrée maintenant, puis à chaque créneau de quatre heures jusqu'au lendemain minuit compris.
    func getTimeline(in context: Context, completion: @escaping (Timeline<OnThisDayEntry>) -> Void) {
        let now = Date()
        let cal = Calendar.current
        var dates = [now]
        let startOfDay = cal.startOfDay(for: now)
        for h in stride(from: 4, through: 24, by: 4) {
            if let d = cal.date(byAdding: .hour, value: h, to: startOfDay), d > now { dates.append(d) }
        }
        let entries = dates.map { OnThisDayEntry.make(at: $0) }
        completion(Timeline(entries: entries, policy: .after(dates.last ?? now.addingTimeInterval(4 * 3600))))
    }
}
