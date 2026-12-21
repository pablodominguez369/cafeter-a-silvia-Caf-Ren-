/**
 * Legal texts (privacy, cookies, legal notice).
 *
 * IMPORTANT: these are drafts adapted to the services this website actually
 * uses. They MUST be reviewed by a legal professional and completed with the
 * owner's data (from /admin > Negocio) before publication. The Spanish version
 * is the reference text; the other languages are courtesy translations.
 */
import type { ReactNode } from "react";
import type { BusinessInfo } from "@/lib/types";
import type { Locale } from "@/i18n/routing";

export type LegalDoc = "privacy" | "cookies" | "legal";

type Ctx = {
  b: BusinessInfo;
  pending: (field: "legalName" | "taxId" | "address" | "email" | "registry") => string;
  privacyUrl: string;
  cookiesUrl: string;
};

function holder(ctx: Ctx) {
  const { b, pending } = ctx;
  const address = b.address_line ? `${b.address_line}, ${b.postal_code ?? ""} ${b.city}`.replace(/\s+/g, " ") : pending("address");
  return {
    name: b.legal_name ?? pending("legalName"),
    taxId: b.tax_id ?? pending("taxId"),
    address,
    email: b.email ?? pending("email"),
  };
}

// -----------------------------------------------------------------------------
// ESPAÑOL (texto de referencia)
// -----------------------------------------------------------------------------
const es: Record<LegalDoc, (ctx: Ctx) => ReactNode> = {
  privacy: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Responsable del tratamiento</h2>
        <ul>
          <li>Titular: {h.name}</li>
          <li>NIF/CIF: {h.taxId}</li>
          <li>Domicilio: {h.address}</li>
          <li>Correo de contacto: {h.email}</li>
        </ul>
        <h2>2. Qué datos tratamos y para qué</h2>
        <p>
          <strong>Reservas de mesa.</strong> Nombre, correo electrónico, teléfono, fecha, hora, número de personas y, si
          los indicas, comentarios (por ejemplo, alergias). Los usamos para gestionar tu reserva, confirmarla, enviarte
          recordatorios y avisarte de cambios o cancelaciones. Si nos indicas alergias o intolerancias, solo se usan para
          atender tu reserva.
        </p>
        <p>
          <strong>Contacto.</strong> Si nos escribes por correo, teléfono o WhatsApp, usaremos tus datos para responderte.
        </p>
        <p>
          <strong>Seguridad.</strong> Para evitar abusos (spam o envíos masivos) guardamos de forma temporal un valor
          cifrado (hash) derivado de la dirección IP; no almacenamos la dirección IP en claro.
        </p>
        <h2>3. Base jurídica</h2>
        <ul>
          <li>Reservas: aplicación de medidas precontractuales y ejecución de la prestación solicitada (art. 6.1.b RGPD).</li>
          <li>Consultas de contacto: tu consentimiento al contactarnos y nuestro interés legítimo en responder (art. 6.1.a y 6.1.f RGPD).</li>
          <li>Prevención de abusos y seguridad de la web: interés legítimo (art. 6.1.f RGPD).</li>
          <li>Contenido externo (mapa de Google): tu consentimiento, que puedes retirar en cualquier momento.</li>
        </ul>
        <h2>4. Conservación</h2>
        <p>
          Conservamos los datos de las reservas durante el tiempo necesario para gestionarlas y atender posibles
          reclamaciones. Pasados 24 meses desde la fecha de la reserva, los datos personales se anonimizan
          automáticamente. Los registros de seguridad se eliminan en un plazo máximo de 24 horas.
        </p>
        <h2>5. Destinatarios y encargados del tratamiento</h2>
        <p>No cedemos tus datos a terceros salvo obligación legal. Para prestar el servicio utilizamos proveedores que actúan como encargados del tratamiento:</p>
        <ul>
          <li>Supabase (base de datos y autenticación del panel privado).</li>
          <li>Vercel (alojamiento de la web).</li>
          <li>Resend (envío de correos de reserva).</li>
          <li>Meta Platforms – WhatsApp Business Platform (solo si se activan las notificaciones por WhatsApp).</li>
          <li>Google (mapa interactivo, solo si aceptas el contenido externo).</li>
        </ul>
        <p>
          Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo. En ese caso, las
          transferencias se amparan en las garantías previstas en el RGPD (decisión de adecuación, como el Marco de
          Privacidad de Datos UE-EE. UU., o cláusulas contractuales tipo). [Pendiente: confirmar región de
          alojamiento y garantías de cada proveedor contratado.]
        </p>
        <h2>6. Tus derechos</h2>
        <p>
          Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y
          portabilidad escribiendo a {h.email}. También puedes modificar o cancelar tu reserva desde el enlace personal
          que te enviamos por correo. Si consideras que no hemos atendido correctamente tu solicitud, puedes reclamar
          ante la Agencia Española de Protección de Datos (www.aepd.es).
        </p>
        <h2>7. Seguridad</h2>
        <p>
          Aplicamos medidas técnicas y organizativas adecuadas: conexión cifrada (HTTPS), acceso restringido al panel
          de administración, control de acceso a nivel de base de datos y enlaces de gestión de reservas con códigos
          aleatorios que no se almacenan en claro.
        </p>
      </>
    );
  },
  cookies: (ctx) => (
    <>
      <h2>1. Qué son las cookies y tecnologías similares</h2>
      <p>
        Son pequeños archivos o datos que se guardan en tu navegador. Esta web utiliza el mínimo imprescindible y no
        utiliza cookies de analítica ni de publicidad.
      </p>
      <h2>2. Qué utilizamos</h2>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Finalidad</th>
            <th>Duración</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>cr_consent (almacenamiento local)</td>
            <td>Propia, necesaria</td>
            <td>Recordar tus preferencias de consentimiento.</td>
            <td>Hasta que la borres</td>
          </tr>
          <tr>
            <td>sb-* (solo en /admin)</td>
            <td>Propia, técnica</td>
            <td>Mantener la sesión del propietario en el panel privado.</td>
            <td>Sesión / hasta cerrar sesión</td>
          </tr>
          <tr>
            <td>Cookies de Google Maps</td>
            <td>Terceros, contenido externo</td>
            <td>Mostrar el mapa interactivo. Solo se cargan si aceptas el contenido externo.</td>
            <td>Según Google</td>
          </tr>
        </tbody>
      </table>
      <h2>3. Cómo gestionar tu consentimiento</h2>
      <p>
        Puedes aceptar o rechazar el contenido externo en el aviso que aparece al entrar y cambiar tu decisión en
        cualquier momento desde el enlace «Configurar cookies» del pie de página. También puedes borrar los datos
        guardados desde la configuración de tu navegador.
      </p>
      <p>
        Más información sobre cómo tratamos tus datos en la <a href={ctx.privacyUrl}>política de privacidad</a>.
      </p>
    </>
  ),
  legal: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Datos identificativos</h2>
        <p>En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa:</p>
        <ul>
          <li>Titular: {h.name}</li>
          <li>Nombre comercial: {ctx.b.name}</li>
          <li>NIF/CIF: {h.taxId}</li>
          <li>Domicilio: {h.address}</li>
          <li>Correo electrónico: {h.email}</li>
          <li>Datos registrales: {ctx.pending("registry")}</li>
        </ul>
        <h2>2. Condiciones de uso</h2>
        <p>
          El acceso a esta web atribuye la condición de usuario e implica la aceptación de estas condiciones. El usuario
          se compromete a hacer un uso adecuado de los contenidos y a no emplearlos para actividades ilícitas.
        </p>
        <h2>3. Propiedad intelectual e industrial</h2>
        <p>
          El logotipo, el nombre comercial, los textos y las fotografías del establecimiento son titularidad de{" "}
          {h.name} o se usan con autorización. Queda prohibida su reproducción sin permiso expreso.
        </p>
        <h2>4. Responsabilidad</h2>
        <p>
          La información de la carta, precios, horarios y disponibilidad puede cambiar. Ante cualquier duda,
          consulta directamente con el establecimiento. No nos hacemos responsables de los contenidos de webs de
          terceros enlazadas.
        </p>
        <h2>5. Legislación aplicable</h2>
        <p>Estas condiciones se rigen por la legislación española.</p>
      </>
    );
  },
};

// -----------------------------------------------------------------------------
// ENGLISH (courtesy translation)
// -----------------------------------------------------------------------------
const en: Record<LegalDoc, (ctx: Ctx) => ReactNode> = {
  privacy: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Data controller</h2>
        <ul>
          <li>Owner: {h.name}</li>
          <li>Tax ID: {h.taxId}</li>
          <li>Address: {h.address}</li>
          <li>Contact email: {h.email}</li>
        </ul>
        <h2>2. What data we process and why</h2>
        <p>
          <strong>Table bookings.</strong> Name, email, phone, date, time, number of guests and any comments you add
          (e.g. allergies). We use them to manage, confirm and remind you of your booking and to inform you of changes or
          cancellations.
        </p>
        <p>
          <strong>Contact.</strong> If you write or call us, we use your details to reply.
        </p>
        <p>
          <strong>Security.</strong> To prevent abuse we temporarily store a hashed value derived from your IP address; the IP itself is not stored.
        </p>
        <h2>3. Legal basis</h2>
        <ul>
          <li>Bookings: steps taken at your request prior to/performance of the service (Art. 6(1)(b) GDPR).</li>
          <li>Contact requests: your consent and our legitimate interest in replying (Art. 6(1)(a) and (f) GDPR).</li>
          <li>Abuse prevention and website security: legitimate interest (Art. 6(1)(f) GDPR).</li>
          <li>External content (Google map): your consent, which you can withdraw at any time.</li>
        </ul>
        <h2>4. Retention</h2>
        <p>Booking data is kept as long as needed to manage the booking and possible claims, and is automatically anonymised 24 months after the booking date. Security records are deleted within 24 hours.</p>
        <h2>5. Recipients and processors</h2>
        <p>We do not share your data with third parties unless legally required. Service providers acting as processors: Supabase (database), Vercel (hosting), Resend (booking emails), Meta WhatsApp Business Platform (only if WhatsApp notifications are enabled) and Google (interactive map, only with your consent). Transfers outside the EEA, if any, rely on GDPR safeguards (adequacy decisions or standard contractual clauses).</p>
        <h2>6. Your rights</h2>
        <p>You can exercise your rights of access, rectification, erasure, objection, restriction and portability by writing to {h.email}. You may lodge a complaint with the Spanish Data Protection Agency (www.aepd.es).</p>
        <h2>7. Security</h2>
        <p>We apply appropriate technical and organisational measures: HTTPS, restricted admin access, database-level access control and random booking-management links that are not stored in plain text.</p>
        <p><em>The Spanish version of this text prevails.</em></p>
      </>
    );
  },
  cookies: (ctx) => (
    <>
      <h2>1. What we use</h2>
      <p>This website uses the bare minimum and no analytics or advertising cookies.</p>
      <table>
        <thead>
          <tr><th>Name</th><th>Type</th><th>Purpose</th><th>Duration</th></tr>
        </thead>
        <tbody>
          <tr><td>cr_consent (local storage)</td><td>First-party, necessary</td><td>Remember your consent choices.</td><td>Until you delete it</td></tr>
          <tr><td>sb-* (only in /admin)</td><td>First-party, technical</td><td>Keep the owner signed in to the private area.</td><td>Session</td></tr>
          <tr><td>Google Maps cookies</td><td>Third-party, external content</td><td>Display the interactive map, only if you accept external content.</td><td>Set by Google</td></tr>
        </tbody>
      </table>
      <h2>2. Managing your consent</h2>
      <p>You can change your choice at any time with the “Cookie settings” link in the footer. See also our <a href={ctx.privacyUrl}>privacy policy</a>.</p>
    </>
  ),
  legal: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Website owner</h2>
        <ul>
          <li>Owner: {h.name}</li>
          <li>Trade name: {ctx.b.name}</li>
          <li>Tax ID: {h.taxId}</li>
          <li>Address: {h.address}</li>
          <li>Email: {h.email}</li>
          <li>Registry details: {ctx.pending("registry")}</li>
        </ul>
        <h2>2. Terms of use</h2>
        <p>By using this website you accept these terms and agree to use its content lawfully.</p>
        <h2>3. Intellectual property</h2>
        <p>The logo, trade name, texts and photographs of the café belong to {h.name} or are used with permission.</p>
        <h2>4. Liability</h2>
        <p>Menu, prices, opening hours and availability may change. Please check directly with the café if in doubt.</p>
        <h2>5. Applicable law</h2>
        <p>These terms are governed by Spanish law. The Spanish version prevails.</p>
      </>
    );
  },
};

// -----------------------------------------------------------------------------
// DEUTSCH (Übersetzung)
// -----------------------------------------------------------------------------
const de: Record<LegalDoc, (ctx: Ctx) => ReactNode> = {
  privacy: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Verantwortlicher</h2>
        <ul>
          <li>Inhaber: {h.name}</li>
          <li>Steuernummer: {h.taxId}</li>
          <li>Anschrift: {h.address}</li>
          <li>Kontakt-E-Mail: {h.email}</li>
        </ul>
        <h2>2. Welche Daten wir verarbeiten und wozu</h2>
        <p><strong>Tischreservierungen.</strong> Name, E-Mail, Telefon, Datum, Uhrzeit, Personenzahl und ggf. Anmerkungen (z. B. Allergien), um Ihre Reservierung zu verwalten, zu bestätigen, Sie zu erinnern und über Änderungen zu informieren.</p>
        <p><strong>Kontakt.</strong> Wenn Sie uns schreiben oder anrufen, verwenden wir Ihre Daten zur Beantwortung.</p>
        <p><strong>Sicherheit.</strong> Zur Missbrauchsvermeidung speichern wir vorübergehend einen Hash-Wert Ihrer IP-Adresse, nicht die IP-Adresse selbst.</p>
        <h2>3. Rechtsgrundlage</h2>
        <ul>
          <li>Reservierungen: Art. 6 Abs. 1 lit. b DSGVO.</li>
          <li>Kontaktanfragen: Art. 6 Abs. 1 lit. a und f DSGVO.</li>
          <li>Missbrauchsvermeidung: berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO.</li>
          <li>Externe Inhalte (Google-Karte): Ihre jederzeit widerrufliche Einwilligung.</li>
        </ul>
        <h2>4. Speicherdauer</h2>
        <p>Reservierungsdaten werden 24 Monate nach dem Reservierungsdatum automatisch anonymisiert. Sicherheitsprotokolle werden innerhalb von 24 Stunden gelöscht.</p>
        <h2>5. Empfänger und Auftragsverarbeiter</h2>
        <p>Supabase (Datenbank), Vercel (Hosting), Resend (E-Mails), Meta WhatsApp Business Platform (nur falls aktiviert) und Google (Karte, nur mit Einwilligung). Übermittlungen außerhalb des EWR erfolgen auf Grundlage der Garantien der DSGVO.</p>
        <h2>6. Ihre Rechte</h2>
        <p>Auskunft, Berichtigung, Löschung, Widerspruch, Einschränkung und Datenübertragbarkeit: schreiben Sie an {h.email}. Beschwerderecht bei der spanischen Datenschutzbehörde (www.aepd.es).</p>
        <p><em>Maßgeblich ist die spanische Fassung.</em></p>
      </>
    );
  },
  cookies: (ctx) => (
    <>
      <h2>1. Was wir verwenden</h2>
      <p>Diese Website verwendet nur das Nötigste und keine Analyse- oder Werbe-Cookies.</p>
      <table>
        <thead>
          <tr><th>Name</th><th>Art</th><th>Zweck</th><th>Dauer</th></tr>
        </thead>
        <tbody>
          <tr><td>cr_consent (lokaler Speicher)</td><td>Eigen, notwendig</td><td>Ihre Einwilligungsauswahl speichern.</td><td>Bis zur Löschung</td></tr>
          <tr><td>sb-* (nur /admin)</td><td>Eigen, technisch</td><td>Anmeldung des Inhabers im privaten Bereich.</td><td>Sitzung</td></tr>
          <tr><td>Google-Maps-Cookies</td><td>Dritte, externe Inhalte</td><td>Interaktive Karte, nur nach Einwilligung.</td><td>Laut Google</td></tr>
        </tbody>
      </table>
      <h2>2. Einwilligung verwalten</h2>
      <p>Über den Link „Cookie-Einstellungen“ in der Fußzeile können Sie Ihre Wahl jederzeit ändern. Siehe auch die <a href={ctx.privacyUrl}>Datenschutzerklärung</a>.</p>
    </>
  ),
  legal: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Angaben zum Inhaber</h2>
        <ul>
          <li>Inhaber: {h.name}</li>
          <li>Handelsname: {ctx.b.name}</li>
          <li>Steuernummer: {h.taxId}</li>
          <li>Anschrift: {h.address}</li>
          <li>E-Mail: {h.email}</li>
          <li>Registerangaben: {ctx.pending("registry")}</li>
        </ul>
        <h2>2. Nutzungsbedingungen</h2>
        <p>Mit der Nutzung dieser Website akzeptieren Sie diese Bedingungen.</p>
        <h2>3. Geistiges Eigentum</h2>
        <p>Logo, Handelsname, Texte und Fotos gehören {h.name} oder werden mit Genehmigung verwendet.</p>
        <h2>4. Haftung</h2>
        <p>Speisekarte, Preise, Öffnungszeiten und Verfügbarkeit können sich ändern.</p>
        <h2>5. Anwendbares Recht</h2>
        <p>Es gilt spanisches Recht. Maßgeblich ist die spanische Fassung.</p>
      </>
    );
  },
};

// -----------------------------------------------------------------------------
// FRANÇAIS (traduction)
// -----------------------------------------------------------------------------
const fr: Record<LegalDoc, (ctx: Ctx) => ReactNode> = {
  privacy: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Responsable du traitement</h2>
        <ul>
          <li>Titulaire : {h.name}</li>
          <li>Numéro fiscal : {h.taxId}</li>
          <li>Adresse : {h.address}</li>
          <li>E-mail de contact : {h.email}</li>
        </ul>
        <h2>2. Données traitées et finalités</h2>
        <p><strong>Réservations.</strong> Nom, e-mail, téléphone, date, heure, nombre de personnes et commentaires éventuels (allergies), pour gérer, confirmer et rappeler votre réservation et vous informer des modifications.</p>
        <p><strong>Contact.</strong> Si vous nous écrivez ou appelez, nous utilisons vos données pour vous répondre.</p>
        <p><strong>Sécurité.</strong> Pour éviter les abus, nous conservons temporairement une empreinte (hash) dérivée de votre adresse IP, jamais l’adresse IP elle-même.</p>
        <h2>3. Base juridique</h2>
        <ul>
          <li>Réservations : art. 6.1.b RGPD.</li>
          <li>Demandes de contact : art. 6.1.a et 6.1.f RGPD.</li>
          <li>Prévention des abus : intérêt légitime, art. 6.1.f RGPD.</li>
          <li>Contenu externe (carte Google) : votre consentement, révocable à tout moment.</li>
        </ul>
        <h2>4. Conservation</h2>
        <p>Les données de réservation sont anonymisées automatiquement 24 mois après la date de la réservation. Les journaux de sécurité sont supprimés sous 24 heures.</p>
        <h2>5. Destinataires et sous-traitants</h2>
        <p>Supabase (base de données), Vercel (hébergement), Resend (e-mails), Meta WhatsApp Business Platform (uniquement si activé) et Google (carte, uniquement avec votre consentement). Les transferts hors EEE reposent sur les garanties du RGPD.</p>
        <h2>6. Vos droits</h2>
        <p>Accès, rectification, effacement, opposition, limitation et portabilité : écrivez à {h.email}. Vous pouvez saisir l’autorité espagnole de protection des données (www.aepd.es).</p>
        <p><em>La version espagnole fait foi.</em></p>
      </>
    );
  },
  cookies: (ctx) => (
    <>
      <h2>1. Ce que nous utilisons</h2>
      <p>Ce site utilise le strict minimum, sans cookies d’analyse ni de publicité.</p>
      <table>
        <thead>
          <tr><th>Nom</th><th>Type</th><th>Finalité</th><th>Durée</th></tr>
        </thead>
        <tbody>
          <tr><td>cr_consent (stockage local)</td><td>Interne, nécessaire</td><td>Mémoriser vos choix de consentement.</td><td>Jusqu’à suppression</td></tr>
          <tr><td>sb-* (uniquement /admin)</td><td>Interne, technique</td><td>Maintenir la session du propriétaire.</td><td>Session</td></tr>
          <tr><td>Cookies Google Maps</td><td>Tiers, contenu externe</td><td>Afficher la carte interactive, uniquement avec consentement.</td><td>Selon Google</td></tr>
        </tbody>
      </table>
      <h2>2. Gérer votre consentement</h2>
      <p>Modifiez votre choix à tout moment via le lien « Paramètres des cookies » en pied de page. Voir aussi la <a href={ctx.privacyUrl}>politique de confidentialité</a>.</p>
    </>
  ),
  legal: (ctx) => {
    const h = holder(ctx);
    return (
      <>
        <h2>1. Éditeur du site</h2>
        <ul>
          <li>Titulaire : {h.name}</li>
          <li>Nom commercial : {ctx.b.name}</li>
          <li>Numéro fiscal : {h.taxId}</li>
          <li>Adresse : {h.address}</li>
          <li>E-mail : {h.email}</li>
          <li>Immatriculation : {ctx.pending("registry")}</li>
        </ul>
        <h2>2. Conditions d’utilisation</h2>
        <p>L’utilisation de ce site implique l’acceptation des présentes conditions.</p>
        <h2>3. Propriété intellectuelle</h2>
        <p>Le logo, le nom commercial, les textes et les photos appartiennent à {h.name} ou sont utilisés avec autorisation.</p>
        <h2>4. Responsabilité</h2>
        <p>La carte, les prix, les horaires et la disponibilité peuvent changer.</p>
        <h2>5. Droit applicable</h2>
        <p>Droit espagnol. La version espagnole fait foi.</p>
      </>
    );
  },
};

const docs: Record<Locale, Record<LegalDoc, (ctx: Ctx) => ReactNode>> = { es, en, de, fr };

export function renderLegal(locale: Locale, doc: LegalDoc, ctx: Ctx): ReactNode {
  return docs[locale][doc](ctx);
}
