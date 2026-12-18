import type { FamilyState } from "./types";

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function seedState(): FamilyState {
  const today = todayISO();
  const now = new Date().toISOString();
  return {
    seniorName: "Margarete",
    members: [
      { id: "margarete", name: "Margarete Weber", role: "SENIOR", relation: "Mutter / Oma", initials: "MW" },
      { id: "anna", name: "Anna Weber", role: "RELATIVE", relation: "Tochter", initials: "AW" },
      { id: "jonas", name: "Jonas Weber", role: "RELATIVE", relation: "Enkel", initials: "JW" },
      { id: "pflege", name: "Pflegedienst Sonnenschein", role: "PARTNER", relation: "Pflegepartner", initials: "PS" },
      { id: "apotheke", name: "Stadt-Apotheke", role: "PARTNER", relation: "Apotheke", initials: "SA" },
    ],
    tasks: [
      { id: "t1", title: "Morgens Tabletten einnehmen", description: "Blutdrucktablette mit einem Glas Wasser.", status: "DONE", priority: "HIGH", assigneeId: "margarete", dueTime: "08:00", dueDate: today, category: "Gesundheit", createdBy: "Anna Weber", createdAt: now, completedAt: now, shared: true },
      { id: "t2", title: "Spaziergang im Park", description: "30 Minuten, Rollator mitnehmen, danach Tee.", status: "OPEN", priority: "MEDIUM", assigneeId: "jonas", dueTime: "10:30", dueDate: today, category: "Alltag", createdBy: "Anna Weber", createdAt: now, shared: true },
      { id: "t3", title: "Rezept bei der Apotheke abholen", status: "OPEN", priority: "HIGH", assigneeId: "apotheke", dueTime: "12:00", dueDate: today, category: "Gesundheit", createdBy: "CareCircle Assistent", createdAt: now, shared: true },
      { id: "t4", title: "Einkauf: Milch, Brot, Äpfel", status: "OPEN", priority: "LOW", assigneeId: "anna", dueTime: "16:00", dueDate: today, category: "Einkauf", createdBy: "Margarete Weber", createdAt: now, shared: false },
      { id: "t5", title: "Videoanruf mit den Enkeln", status: "OPEN", priority: "MEDIUM", assigneeId: "jonas", dueTime: "18:30", dueDate: today, category: "Familie", createdBy: "Jonas Weber", createdAt: now, shared: true },
      { id: "t6", title: "Blutdruck messen und eintragen", status: "OPEN", priority: "HIGH", assigneeId: "pflege", dueTime: "19:00", dueDate: today, category: "Gesundheit", createdBy: "Pflegedienst Sonnenschein", createdAt: now, shared: true },
      { id: "t7", title: "Kleine Bewegung: 5 Minuten Schulterkreisen", description: "Sanft, im Sitzen. Nur so viel, wie gut tut.", status: "OPEN", priority: "LOW", assigneeId: "margarete", dueTime: "11:15", dueDate: today, category: "Bewegung", createdBy: "CareCircle Assistent", createdAt: now, shared: true },
      { id: "t8", title: "Technik-Hilfe: Fotos auf dem Handy ansehen", description: "Jonas zeigt Schritt für Schritt, wie die Familienfotos geöffnet werden.", status: "OPEN", priority: "LOW", assigneeId: "jonas", dueTime: "17:00", dueDate: today, category: "Technik", createdBy: "Jonas Weber", createdAt: now, shared: true },
    ],
    appointments: [
      { id: "a1", title: "Hausarzt-Kontrolle", withWhom: "Dr. Lehmann", date: todayISO(1), time: "09:15", location: "Praxis Dr. Lehmann, Lindenstraße 12", note: "Medikamentenplan mitnehmen." },
      { id: "a2", title: "Physiotherapie", withWhom: "Praxis Bewegung", date: todayISO(3), time: "11:00", location: "Praxis Bewegung, Markt 4" },
      { id: "a3", title: "Geburtstag von Jonas", withWhom: "Familie Weber", date: todayISO(5), time: "15:00", location: "Bei Anna zu Hause", note: "Kuchen ist bestellt." },
    ],
    notes: [
      { id: "n1", title: "Medikamentenplan", body: "Margarete nimmt morgens eine Blutdrucktablette und abends eine Magentablette. Neue Rezepte holt die Stadt-Apotheke ab und liefert sie nach Hause.", tags: ["medikamente", "tabletten", "rezept", "apotheke", "blutdruck"], source: "Familiennotiz von Anna", updatedAt: now, context: { type: "medication", morning: "Blutdrucktablette", evening: "Magentablette" } },
      { id: "n2", title: "Allergien und Hinweise", body: "Allergie gegen Penicillin. Bei Arztbesuchen immer den Allergiepass und den Medikamentenplan mitnehmen.", tags: ["allergie", "penicillin", "arzt", "allergiepass"], source: "Arztbrief (Familienarchiv)", updatedAt: now, context: { type: "health-note", allergy: "Penicillin" } },
      { id: "n3", title: "Tagesrhythmus", body: "Margarete steht um 7:30 Uhr auf, frühstückt in Ruhe und macht gern einen Spaziergang vor dem Mittagessen. Nach 20 Uhr keine Termine mehr, sie geht früh schlafen.", tags: ["alltag", "spaziergang", "frühstück", "schlafen", "rhythmus"], source: "Familiennotiz von Jonas", updatedAt: now, context: { type: "routine", wakeUp: "07:30", noAppointmentsAfter: "20:00" } },
      { id: "n4", title: "Notfallkontakte", body: "Im Notfall zuerst Anna anrufen, danach den Pflegedienst Sonnenschein. Der Hausnotruf-Knopf hängt neben dem Bett.", tags: ["notfall", "kontakt", "hausnotruf", "anna", "pflegedienst"], source: "Familiennotiz von Anna", updatedAt: now, context: { type: "emergency", firstContact: "Anna Weber" } },
      { id: "n5", title: "Lieblingsessen und Einkauf", body: "Margarete mag Apfelkuchen, Kartoffelsuppe und Kamillentee. Auf der Einkaufsliste stehen fast immer Milch, Brot und Äpfel.", tags: ["essen", "einkauf", "apfelkuchen", "tee", "milch", "brot"], source: "Familiennotiz von Margarete", updatedAt: now, context: { type: "preferences" } },
    ],
    activity: [
      { id: "ac1", actor: "Anna Weber", text: "hat den Tagesplan für heute erstellt.", at: now, kind: "system" },
      { id: "ac2", actor: "Margarete Weber", text: "hat „Morgens Tabletten einnehmen“ erledigt.", at: now, kind: "task" },
      { id: "ac3", actor: "Pflegedienst Sonnenschein", text: "hat den Besuch für 19:00 Uhr bestätigt.", at: now, kind: "appointment" },
    ],
    audit: [],
  };
}
