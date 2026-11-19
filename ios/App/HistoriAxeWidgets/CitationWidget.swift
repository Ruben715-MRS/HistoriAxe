import SwiftUI
import WidgetKit

// H4 « Citation du jour » (petit, moyen, grand, écran verrouillé) : une phrase du recueil de l'app, différente chaque jour.
// Les données sont celles de l'app, assets/citations (index.json et ses lots), embarquées dans le widget (le projet Xcode renvoie au dossier,
// sans copie). Toucher ouvre la fiche de la citation dans l'app (historiaxe://widget/citation/<id>).
struct Citation: Decodable, Hashable {
    let id: String
    let texte: String
    let auteur: String
    let annee: Int
    let vers: Bool?
    let anneeNote: String?
    let fiabilite: String          // attestee | attribuee | apocryphe
    let contexte: String

    // La règle de CitationsCore.formatYear : « vers 480 av. J.-C. », « 1633 ».
    var yearLabel: String {
        let n = abs(annee)
        let text = (vers == true ? "vers " : "") + String(n) + (annee < 0 ? "\u{00A0}av. J.-C." : "")
        return anneeNote.map { "\(text) (\($0))" } ?? text
    }

    var reliability: String? {
        switch fiabilite {
        case "attribuee": return "Attribuée"
        case "apocryphe": return "Apocryphe"
        default: return nil
        }
    }
}

enum CitationStore {
    private struct Index: Decodable { let lots: [String] }
    private struct Lot: Decodable { let citations: [Citation] }

    private static var cache: [Citation]?

    // Tous les lots, dans l'ordre de index.json (comme l'app).
    static var all: [Citation] {
        if let cache { return cache }
        guard let indexURL = Bundle.main.url(forResource: "index", withExtension: "json", subdirectory: "citations"),
              let data = try? Data(contentsOf: indexURL),
              let index = try? JSONDecoder().decode(Index.self, from: data) else { return [] }
        var out: [Citation] = []
        for file in index.lots {
            let name = (file as NSString).deletingPathExtension
            guard let url = Bundle.main.url(forResource: name, withExtension: "json", subdirectory: "citations"),
                  let lotData = try? Data(contentsOf: url),
                  let lot = try? JSONDecoder().decode(Lot.self, from: lotData) else { continue }
            out += lot.citations
        }
        cache = out
        return out
    }

    // La citation d'un jour : on avance de 37 places par jour dans le recueil, pour que deux jours de suite ne tombent pas sur deux phrases
    // du même lot (les lots sont rangés par thème). Un pas premier avec la taille du recueil passe par toutes les citations.
    static func citation(for date: Date) -> Citation? {
        let list = all
        guard !list.isEmpty else { return nil }
        let calendar = Calendar.current
        let epoch = calendar.date(from: DateComponents(year: 2026, month: 1, day: 1)) ?? Date(timeIntervalSince1970: 0)
        let day = calendar.dateComponents([.day], from: calendar.startOfDay(for: epoch), to: calendar.startOfDay(for: date)).day ?? 0
        var step = 37
        while gcd(step, list.count) != 1 { step += 1 }
        let n = list.count
        return list[((day % n) * step % n + n) % n]
    }

    private static func gcd(_ a: Int, _ b: Int) -> Int { b == 0 ? a : gcd(b, a % b) }
}

struct CitationEntry: TimelineEntry {
    let date: Date
    let citation: Citation?

    static let sample = CitationEntry(date: Date(), citation: Citation(
        id: "cit_confucius_reciprocite", texte: "Ce que tu ne désires pas pour toi-même, ne l'impose pas aux autres.", auteur: "Confucius",
        annee: -480, vers: true, anneeNote: nil, fiabilite: "attestee",
        contexte: "Un disciple demande s'il existe un seul mot qui puisse guider toute une vie. Confucius répond : la réciprocité (shu), et il la résume par cette phrase."))
}

struct CitationProvider: TimelineProvider {
    func placeholder(in context: Context) -> CitationEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (CitationEntry) -> Void) {
        let entry = CitationEntry(date: Date(), citation: CitationStore.citation(for: Date()))
        completion(entry.citation == nil ? .sample : entry)
    }

    // La citation change à minuit.
    func getTimeline(in context: Context, completion: @escaping (Timeline<CitationEntry>) -> Void) {
        let now = Date()
        let midnight = Calendar.current.startOfDay(for: now).addingTimeInterval(86400 + 1)
        let entries = [now, midnight].map { CitationEntry(date: $0, citation: CitationStore.citation(for: $0)) }
        completion(Timeline(entries: entries, policy: .after(midnight)))
    }
}

struct CitationWidget: Widget {
    let kind = "HistoriAxeCitation"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: CitationProvider()) { entry in
            CitationView(entry: entry)
        }
        .configurationDisplayName("Citation du jour")
        .description("Une phrase qui a marqué l'histoire, avec son auteur et son contexte.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
    }
}

struct CitationView: View {
    @Environment(\.widgetFamily) private var family
    let entry: CitationEntry

    var body: some View {
        content
            .widgetURL(URL(string: "historiaxe://widget/citation/\(entry.citation?.id ?? "")"))
            .axeContainerBackground(for: family)
    }

    @ViewBuilder
    private var content: some View {
        if let c = entry.citation {
            switch family {
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 0) {
                    Text("« \(c.texte) »").font(.caption).lineLimit(3)
                    Text(c.auteur).font(.caption2.weight(.semibold)).widgetAccentable().lineLimit(1)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            default:
                card(for: c)
            }
        } else {
            Text("Citation du jour : ouvrez HistoriAxe").font(.footnote).foregroundStyle(.white)
        }
    }

    private func card(for c: Citation) -> some View {
        let small = family == .systemSmall
        let large = family == .systemLarge
        return VStack(alignment: .leading, spacing: large ? 8 : 4) {
            HStack(alignment: .firstTextBaseline) {
                Image(systemName: "quote.opening")
                    .font(small ? .caption : .callout)
                    .axeGold()
                if !small {
                    Text("Citation du jour")
                        .font(.caption2.weight(.semibold))
                        .textCase(.uppercase)
                        .axeGold()
                }
                Spacer(minLength: 2)
                if let r = c.reliability, !small {
                    Text(r)
                        .font(.caption2.weight(.semibold))
                        .padding(.horizontal, 6)
                        .padding(.vertical, 1)
                        .overlay(Capsule().stroke(Color.axeGold.opacity(0.7), lineWidth: 1))
                        .axeGold()
                }
            }
            Text(c.texte)
                .font(.system(large ? .title3 : (small ? .footnote : .callout), design: .serif).italic())
                .lineLimit(large ? 8 : (small ? 6 : 4))
                .minimumScaleFactor(0.75)
            if !small || c.texte.count < 90 {
                Text(small ? c.auteur : "\(c.auteur) · \(c.yearLabel)")
                    .font(.caption.weight(.semibold))
                    .axeGold()
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            if large {
                Text(c.contexte)
                    .font(.caption)
                    .foregroundStyle(Color.white.opacity(0.75))
                    .lineLimit(7)
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

#Preview("Citation, moyen", as: .systemMedium) {
    CitationWidget()
} timeline: {
    CitationEntry.sample
}

#Preview("Citation, grand", as: .systemLarge) {
    CitationWidget()
} timeline: {
    CitationEntry.sample
}
