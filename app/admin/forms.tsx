import { headingFonts } from "@/lib/security/theme";
import type { Agency, Group } from "@/lib/database/workspace";
import { AdminForm } from "@/components/admin-form";

const helper = "Leave out personal contact, passport and financial details.";
function Language({ value }: { value: string }) {
  return (
    <label>
      Language
      <select name="language" defaultValue={value}>
        <option value="en">English</option>
        <option value="es">Spanish</option>
        <option value="fr">French</option>
      </select>
    </label>
  );
}
function Upload({
  name,
  label,
  multiple = false,
}: {
  name: string;
  label: string;
  multiple?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        name={name}
        multiple={multiple}
        required={multiple}
      />
      <small>
        Authorised fictional images only. JPEG, PNG or WebP. Up to 5 MB each, 16
        MB per form.
      </small>
    </label>
  );
}
function Note({
  name,
  label,
  value,
  help = helper,
}: {
  name: string;
  label: string;
  value?: string;
  help?: string;
}) {
  return (
    <label>
      {label}
      <textarea name={name} rows={3} maxLength={1000} defaultValue={value} />
      <small>{help}</small>
    </label>
  );
}
export function AgencyForm({ data: a }: { data?: Agency }) {
  return (
    <AdminForm
      action="agency"
      agency={a?.id}
      label={a ? "Save settings" : "Create agency"}
    >
      <div className="pair">
        <label>
          Agency name
          <input name="name" maxLength={100} required defaultValue={a?.name} />
        </label>
        <label>
          Agent name
          <input
            name="agent"
            required
            maxLength={100}
            defaultValue={a?.agent_name}
          />
        </label>
        <label>
          Notification email
          <input
            type="email"
            name="email"
            placeholder="alex@example.invalid"
            required
            defaultValue={a?.notification_email}
          />
          <small>Fictional address only. No email will be sent.</small>
        </label>
        <Language value={a?.default_language ?? "en"} />
        <label>
          Destination timezone
          <select
            name="timezone"
            defaultValue={a?.timezone ?? "Africa/Casablanca"}
          >
            {["UTC", ...Intl.supportedValuesOf("timeZone")].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Brand accent
          <input
            type="color"
            name="accent"
            defaultValue={a?.brand_colour ?? "#163d34"}
          />
        </label>
        <label>
          Page background
          <input
            type="color"
            name="background"
            defaultValue={a?.background_colour ?? "#f8f8f5"}
          />
        </label>
        <label>
          Heading font
          <select name="font" defaultValue={a?.heading_font ?? "dm-sans"}>
            {headingFonts.map((key) => (
              <option key={key} value={key}>
                {
                  {
                    "dm-sans": "DM Sans",
                    inter: "Inter",
                    playfair: "Playfair Display",
                    montserrat: "Montserrat",
                    lora: "Lora",
                  }[key]
                }
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="pair">
        <Upload
          name="logo"
          label={a?.logo_url ? "Replace logo" : "Agency logo"}
        />
        <Upload
          name="portrait"
          label={a?.agent_photo_url ? "Replace agent photo" : "Agent photo"}
        />
      </div>
    </AdminForm>
  );
}
export function GroupForm({
  agency,
  source,
  duplicate,
}: {
  agency: Agency;
  source?: Group;
  duplicate?: boolean;
}) {
  return (
    <AdminForm
      action={duplicate ? "duplicate" : source ? "edit" : "collection"}
      agency={agency.id}
      collection={source?.id}
      label={
        duplicate
          ? "Duplicate collection"
          : source
            ? "Save collection"
            : "Create collection"
      }
    >
      {duplicate && (
        <p>
          Keep the agency and active homes. Start with a new buyer, no link, no
          feedback and no requests.
        </p>
      )}
      <div className="pair">
        <label>
          Buyer reference or first name
          <input
            name="buyer"
            required
            maxLength={90}
            defaultValue={duplicate ? "" : source?.buyer_reference}
          />
        </label>
        <label>
          Destination
          <input
            name="destination"
            required
            maxLength={100}
            defaultValue={source?.destination_label}
            placeholder="Marrakech, Morocco"
          />
        </label>
        <Language value={source?.language ?? agency.default_language} />
      </div>
      <Note
        name="introduction"
        label="Intro note"
        value={duplicate ? "" : (source?.introduction ?? "")}
        help={"Include the budget, purpose and visit dates here. " + helper}
      />
    </AdminForm>
  );
}
export function HomeForm({
  agency,
  collection,
}: {
  agency: string;
  collection: string;
}) {
  return (
    <AdminForm
      action="property"
      agency={agency}
      collection={collection}
      label="Add home"
    >
      <div className="pair">
        <label>
          Property title
          <input required name="title" maxLength={140} />
        </label>
        <label>
          Approximate location
          <input required name="location" maxLength={140} />
        </label>
        <label>
          Price
          <input
            required
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            max="999999999999"
          />
        </label>
        <label>
          Currency
          <select name="currency" defaultValue="EUR">
            {Intl.supportedValuesOf("currency").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="pair">
        {["Bedrooms", "Bathrooms", "Area"].map((name) => (
          <label key={name}>
            {name === "Area" ? "Floor area (m²)" : name}
            <input
              required
              type="number"
              name={name.toLowerCase()}
              min={name === "Area" ? 1 : 0}
              max={name === "Area" ? 9999999 : 99}
            />
          </label>
        ))}
      </div>
      <div className="pair">
        {[1, 2, 3].map((i) => (
          <label key={i}>
            Key feature {i}
            <input required name="features" maxLength={90} />
          </label>
        ))}
      </div>
      <label>
        Description
        <textarea required rows={4} name="description" maxLength={4000} />
        <small>{helper}</small>
      </label>
      <Note name="note" label="Agent note for the buyer (optional)" />
      <Note name="internal" label="Internal source note · founder only" />
      <Upload label="Property photos · 1 to 8" name="photos" multiple />
    </AdminForm>
  );
}
