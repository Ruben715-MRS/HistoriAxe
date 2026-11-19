import SwiftUI
import UIKit
import WidgetKit

// H5 « Portrait du jour » (petit, moyen, grand) : le visage de la question « Qui est-ce ? » du jour (js/modes/whois.js). Le petit carré ne
// montre que le portrait, sur toute sa surface. Le moyen et le grand montrent les quatre noms proposés tant qu'on n'a pas répondu dans l'app,
// puis le nom, la date et le résultat.
// Toucher ouvre le portrait du jour dans l'app. L'image est copiée par l'app dans l'espace partagé (WidgetBridge.setImage).
struct PortraitEntry: TimelineEntry {
    let date: Date
    let portrait: StreakFile.Portrait?
    let image: UIImage?
    let current: Bool        // la question est celle d'aujourd'hui (sinon : l'app n'a pas encore été ouverte depuis 5 h UTC)

    static func make(at date: Date) -> PortraitEntry {
        let portrait = StreakFile.load()?.portrait
        var image: UIImage?
        if let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: StreakShared.appGroup) {
            image = UIImage(contentsOfFile: dir.appendingPathComponent("portrait.jpg").path)
        }
        return PortraitEntry(date: date, portrait: portrait, image: image, current: portrait?.seed == StreakDays.dailySeed(date))
    }

    static let sample = PortraitEntry(
        date: Date(),
        portrait: StreakFile.Portrait(seed: "", name: "Alexis Ier Comnène", dates: "1058",
                                      options: ["Godefroy de Bouillon", "Alexis Ier Comnène", "Henri IV du Saint-Empire", "Vladimir II Monomaque"],
                                      image: "", answered: false, correct: nil),
        image: nil, current: true)
}

struct PortraitProvider: TimelineProvider {
    func placeholder(in context: Context) -> PortraitEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (PortraitEntry) -> Void) {
        let entry = PortraitEntry.make(at: Date())
        completion(entry.portrait == nil ? .sample : entry)
    }

    // Maintenant, puis au changement de question (5 h UTC, comme le Défi du jour).
    func getTimeline(in context: Context, completion: @escaping (Timeline<PortraitEntry>) -> Void) {
        let now = Date()
        let reset = StreakDays.nextDailyReset(after: now)
        completion(Timeline(entries: [PortraitEntry.make(at: now), PortraitEntry.make(at: reset.addingTimeInterval(1))], policy: .after(reset)))
    }
}

struct PortraitWidget: Widget {
    let kind = "HistoriAxePortrait"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PortraitProvider()) { entry in
            PortraitView(entry: entry)
        }
        .configurationDisplayName("Portrait du jour")
        .description("Un visage de l'histoire : saurez-vous dire qui c'est ?")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct PortraitView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PortraitEntry

    var body: some View {
        if family == .systemSmall, entry.current, entry.portrait != nil, let image = entry.image {
            // Le petit carré : le portrait seul, d'un bord à l'autre, sans texte (on sait qu'il s'agit de deviner qui c'est). Calé en
            // haut, pour garder le visage quand l'image est plus haute que large.
            Color.clear
                .widgetURL(URL(string: "historiaxe://widget/portrait"))
                .containerBackground(for: .widget) {
                    Image(uiImage: image)
                        .resizable()
                        .scaledToFill()
                        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity, alignment: .top)
                        .clipped()
                }
        } else {
            content
                .widgetURL(URL(string: "historiaxe://widget/portrait"))
                .axeContainerBackground(for: family)
        }
    }

    private var answered: Bool { entry.current && entry.portrait?.answered == true }

    @ViewBuilder
    private var content: some View {
        if let p = entry.portrait, entry.current {
            switch family {
            case .systemSmall:
                // Sans image (pas encore copiée par l'app) : un cadre vide ; avec image, voir body.
                picture(maxHeight: .infinity)
            case .systemLarge:
                VStack(alignment: .leading, spacing: 10) {
                    title
                    HStack(alignment: .top, spacing: 14) {
                        picture(maxHeight: 230)
                            .frame(width: 170)
                        details(p).frame(maxWidth: .infinity, alignment: .leading)
                    }
                    Spacer(minLength: 0)
                }
            default:
                HStack(alignment: .top, spacing: 12) {
                    picture(maxHeight: .infinity)
                        .frame(width: 100)
                    VStack(alignment: .leading, spacing: 4) {
                        title
                        details(p)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        } else {
            VStack(alignment: .leading, spacing: 4) {
                title
                Text(entry.portrait == nil ? "Ouvrez HistoriAxe pour recevoir le portrait du jour." : "Un nouveau portrait vous attend : ouvrez HistoriAxe.")
                    .font(.footnote)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private var title: some View {
        Text("Portrait du jour")
            .font(.caption2.weight(.semibold))
            .textCase(.uppercase)
            .axeGold()
    }

    @ViewBuilder
    private func picture(maxHeight: CGFloat) -> some View {
        if let image = entry.image {
            Image(uiImage: image)
                .resizable()
                .scaledToFill()
                .frame(maxWidth: .infinity, maxHeight: maxHeight)
                .clipShape(RoundedRectangle(cornerRadius: 10))
        } else {
            RoundedRectangle(cornerRadius: 10)
                .fill(Color.white.opacity(0.1))
                .overlay(Image(systemName: "person.crop.square").font(.largeTitle).foregroundStyle(Color.white.opacity(0.5)))
                .frame(maxWidth: .infinity, maxHeight: maxHeight)
        }
    }

    @ViewBuilder
    private func details(_ p: StreakFile.Portrait) -> some View {
        if answered {
            VStack(alignment: .leading, spacing: 4) {
                Text(p.name)
                    .font(.headline)
                    .lineLimit(2)
                    .minimumScaleFactor(0.8)
                Text("Naissance : \(p.dates)")
                    .font(.caption)
                    .foregroundStyle(Color.white.opacity(0.75))
                Label(p.correct == true ? "Bien vu !" : "Raté pour aujourd'hui", systemImage: p.correct == true ? "checkmark.circle.fill" : "xmark.circle")
                    .font(.caption.weight(.semibold))
                    .axeGold()
            }
            .foregroundStyle(.white)
        } else {
            VStack(alignment: .leading, spacing: family == .systemLarge ? 8 : 3) {
                Text("Qui est-ce ?")
                    .font(family == .systemLarge ? .title3.weight(.bold) : .headline)
                ForEach(p.options, id: \.self) { name in
                    HStack(spacing: 5) {
                        Circle().fill(Color.axeGold).frame(width: 4, height: 4)
                        Text(name)
                            .font(family == .systemLarge ? .callout : .caption)
                            .lineLimit(1)
                            .minimumScaleFactor(0.75)
                    }
                }
                if family == .systemLarge {
                    Text("Touchez pour répondre dans l'app.")
                        .font(.caption2)
                        .foregroundStyle(Color.white.opacity(0.6))
                }
            }
            .foregroundStyle(.white)
        }
    }
}

#Preview("Portrait, moyen", as: .systemMedium) {
    PortraitWidget()
} timeline: {
    PortraitEntry.sample
}
