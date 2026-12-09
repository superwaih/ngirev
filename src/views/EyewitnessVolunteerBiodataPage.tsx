'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { recordReporterOnboarded } from '@/data/communityLedger';
import {
  Check, ArrowRight, Camera, X, Upload,
  ChevronDown, Eye, HandHeart, AlertTriangle,
} from 'lucide-react';

// ─── Static data ─────────────────────────────────────────────────────────────

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno',
  'Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT (Abuja)','Gombe',
  'Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos',
  'Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto',
  'Taraba','Yobe','Zamfara',
];

const LGAS: Record<string, string[]> = {
  'Abia':['Aba North','Aba South','Arochukwu','Bende','Ikwuano','Isiala Ngwa North','Isiala Ngwa South','Isuikwuato','Obi Ngwa','Ohafia','Osisioma Ngwa','Ugwunagbo','Ukwa East','Ukwa West','Umuahia North','Umuahia South','Umu Nneochi'],
  'Adamawa':['Demsa','Fufure','Ganye','Guyuk','Gombi','Jada','Hong','Lamurde','Madagali','Maiha','Mayo Belwa','Michika','Mubi North','Mubi South','Numan','Shelleng','Song','Toungo','Yola North','Yola South'],
  'Akwa Ibom':['Abak','Eastern Obolo','Eket','Esit Eket','Essien Udim','Etim Ekpo','Etinan','Ibeno','Ibesikpo Asutan','Ibiono-Ibom','Ika','Ikono','Ikot Abasi','Ikot Ekpene','Ini','Itu','Mbo','Mkpat-Enin','Nsit-Atai','Nsit-Ibom','Nsit-Ubium','Obot Akara','Okobo','Onna','Oron','Oruk Anam','Udung-Uko','Ukanafun','Uruan','Urue-Offong/Oruko','Uyo'],
  'Anambra':['Aguata','Anambra East','Anambra West','Anaocha','Awka North','Awka South','Ayamelum','Dunukofia','Ekwusigo','Idemili North','Idemili South','Ihiala','Njikoka','Nnewi North','Nnewi South','Ogbaru','Onitsha North','Onitsha South','Orumba North','Orumba South','Oyi'],
  'Bauchi':['Alkaleri','Bauchi','Bogoro','Dambam','Darazo','Dass','Gamawa','Ganjuwa','Giade','Itas/Gadau',"Jama'are",'Katagum','Kirfi','Misau','Ningi','Shira','Tafawa Balewa','Toro','Warji','Zaki'],
  'Bayelsa':['Brass','Ekeremor','Kolokuma/Opokuma','Nembe','Ogbia','Sagbama','Southern Ijaw','Yenagoa'],
  'Benue':['Ado','Agatu','Apa','Buruku','Gboko','Guma','Gwer East','Gwer West','Katsina-Ala','Konshisha','Kwande','Logo','Makurdi','Obi','Ogbadibo','Ohimini','Oju','Okpokwu','Otukpo','Tarka','Ukum','Ushongo','Vandeikya'],
  'Borno':['Abadam','Askira/Uba','Bama','Bayo','Biu','Chibok','Damboa','Dikwa','Gubio','Guzamala','Gwoza','Hawul','Jere','Kaga','Kala/Balge','Konduga','Kukawa','Kwaya Kusar','Mafa','Magumeri','Maiduguri','Marte','Mobbar','Monguno','Ngala','Nganzai','Shani'],
  'Cross River':['Abi','Akamkpa','Akpabuyo','Bakassi','Bekwarra','Biase','Boki','Calabar Municipal','Calabar South','Etung','Ikom','Obanliku','Obubra','Obudu','Odukpani','Ogoja','Yakurr','Yala'],
  'Delta':['Aniocha North','Aniocha South','Bomadi','Burutu','Ethiope East','Ethiope West','Ika North East','Ika South','Isoko North','Isoko South','Ndokwa East','Ndokwa West','Okpe','Oshimili North','Oshimili South','Patani','Sapele','Udu','Ughelli North','Ughelli South','Ukwuani','Uvwie','Warri North','Warri South','Warri South West'],
  'Ebonyi':['Abakaliki','Afikpo North','Afikpo South','Ebonyi','Ezza North','Ezza South','Ikwo','Ishielu','Ivo','Izzi','Ohaozara','Ohaukwu','Onicha'],
  'Edo':['Akoko-Edo','Egor','Esan Central','Esan North-East','Esan South-East','Esan West','Etsako Central','Etsako East','Etsako West','Igueben','Ikpoba-Okha','Oredo','Orhionmwon','Ovia North-East','Ovia South-West','Owan East','Owan West','Uhunmwonde'],
  'Ekiti':['Ado Ekiti','Efon','Ekiti East','Ekiti South-West','Ekiti West','Emure','Gbonyin','Ido/Osi','Ijero','Ikere','Ikole','Ilejemeje','Irepodun/Ifelodun','Ise/Orun','Moba','Oye'],
  'Enugu':['Aninri','Awgu','Enugu East','Enugu North','Enugu South','Ezeagu','Igbo Etiti','Igbo Eze North','Igbo Eze South','Isi Uzo','Nkanu East','Nkanu West','Nsukka','Oji River','Udenu','Udi','Uzo Uwani'],
  'FCT (Abuja)':['Abaji','Bwari','Gwagwalada','Kuje','Kwali','Municipal Area Council'],
  'Gombe':['Akko','Balanga','Billiri','Dukku','Funakaye','Gombe','Kaltungo','Kwami','Nafada','Shomgom','Yamaltu/Deba'],
  'Imo':['Aboh Mbaise','Ahiazu Mbaise','Ehime Mbano','Ezinihitte','Ideato North','Ideato South','Ihitte/Uboma','Ikeduru','Isiala Mbano','Isu','Mbaitoli','Ngor Okpala','Njaba','Nkwerre','Nwangele','Obowo','Oguta','Ohaji/Egbema','Okigwe','Onuimo','Orlu','Orsu','Oru East','Oru West','Owerri Municipal','Owerri North','Owerri West'],
  'Jigawa':['Auyo','Babura','Biriniwa','Birnin Kudu','Buji','Dutse','Gagarawa','Garki','Gumel','Guri','Gwaram','Gwiwa','Hadejia','Jahun','Kafin Hausa','Kaugama','Kazaure','Kiri Kasama','Kiyawa','Maigatari','Malam Madori','Miga','Ringim','Roni','Sule-Tankarkar','Taura','Yankwashi'],
  'Kaduna':['Birnin Gwari','Chikun','Giwa','Igabi','Ikara','Jaba',"Jema'a",'Kachia','Kaduna North','Kaduna South','Kagarko','Kajuru','Kaura','Kauru','Kubau','Kudan','Lere','Makarfi','Sabon Gari','Sanga','Soba','Zangon Kataf','Zaria'],
  'Kano':['Ajingi','Albasu','Bagwai','Bebeji','Bichi','Bunkure','Dala','Dambatta','Dawakin Kudu','Dawakin Tofa','Doguwa','Fagge','Gabasawa','Garko','Garun Mallam','Gaya','Gezawa','Gwale','Gwarzo','Kabo','Kano Municipal','Karaye','Kibiya','Kiru','Kumbotso','Kunchi','Kura','Madobi','Makoda','Minjibir','Nassarawa','Rano','Rimin Gado','Rogo','Shanono','Sumaila','Takai','Tarauni','Tofa','Tsanyawa','Tudun Wada','Ungogo','Warawa','Wudil'],
  'Katsina':['Bakori','Batagarawa','Batsari','Baure','Bindawa','Charanchi','Dandume','Danja','Dan Musa','Daura','Dutsi','Dutsin-Ma','Faskari','Funtua','Ingawa','Jibia','Kafur','Kaita','Kankara','Kankia','Katsina','Kurfi','Kusada',"Mai'adua",'Malumfashi','Mani','Mashi','Matazu','Musawa','Rimi','Sabuwa','Safana','Sandamu','Zango'],
  'Kebbi':['Aleiro','Arewa Dandi','Argungu','Augie','Bagudo','Birnin Kebbi','Bunza','Dandi','Fakai','Gwandu','Jega','Kalgo','Koko/Besse','Maiyama','Ngaski','Sakaba','Shanga','Suru','Wasagu/Danko','Yauri','Zuru'],
  'Kogi':['Adavi','Ajaokuta','Ankpa','Bassa','Dekina','Ibaji','Idah','Igalamela-Odolu','Ijumu','Kabba/Bunu','Kogi','Lokoja','Mopa-Muro','Ofu','Ogori/Magongo','Okehi','Okene','Olamaboro','Omala','Yagba East','Yagba West'],
  'Kwara':['Asa','Baruten','Edu','Ekiti','Ifelodun','Ilorin East','Ilorin South','Ilorin West','Irepodun','Isin','Kaiama','Moro','Offa','Oke Ero','Oyun','Pategi'],
  'Lagos':['Agege','Ajeromi-Ifelodun','Alimosho','Amuwo-Odofin','Apapa','Badagry','Epe','Eti-Osa','Ibeju-Lekki','Ifako-Ijaiye','Ikeja','Ikorodu','Kosofe','Lagos Island','Lagos Mainland','Mushin','Ojo','Oshodi-Isolo','Shomolu','Surulere'],
  'Nasarawa':['Akwanga','Awe','Doma','Karu','Keana','Keffi','Kokona','Lafia','Nasarawa','Nasarawa Egon','Obi','Toto','Wamba'],
  'Niger':['Agaie','Agwara','Bida','Borgu','Bosso','Chanchaga','Edati','Gbako','Gurara','Katcha','Kontagora','Lapai','Lavun','Magama','Mariga','Mashegu','Mokwa','Moya','Paikoro','Rafi','Rijau','Shiroro','Suleja','Tafa','Wushishi'],
  'Ogun':['Abeokuta North','Abeokuta South','Ado-Odo/Ota','Egbado North','Egbado South','Ewekoro','Ifo','Ijebu East','Ijebu North','Ijebu North East','Ijebu Ode','Ikenne','Imeko Afon','Ipokia','Obafemi Owode','Odogbolu','Odeda','Ogun Waterside','Remo North','Sagamu'],
  'Ondo':['Akoko North-East','Akoko North-West','Akoko South-East','Akoko South-West','Akure North','Akure South','Ese Odo','Idanre','Ifedore','Ilaje','Ile Oluji/Okeigbo','Irele','Odigbo','Okitipupa','Ondo East','Ondo West','Ose','Owo'],
  'Osun':['Aiyedaade','Aiyedire','Atakunmosa East','Atakunmosa West','Boluwaduro','Boripe','Ede North','Ede South','Egbedore','Ejigbo','Ife Central','Ife East','Ife North','Ife South','Ifedayo','Ifelodun','Ila','Ilesa East','Ilesa West','Irepodun','Irewole','Isokan','Iwo','Obokun','Odo Otin','Ola-Oluwa','Olorunda','Oriade','Orolu','Osogbo'],
  'Oyo':['Afijio','Akinyele','Atiba','Atisbo','Egbeda','Ibadan North','Ibadan North-East','Ibadan North-West','Ibadan South-East','Ibadan South-West','Ibarapa Central','Ibarapa East','Ibarapa North','Ido','Irepo','Iseyin','Itesiwaju','Iwajowa','Kajola','Lagelu','Ogbomosho North','Ogbomosho South','Ogo Oluwa','Olorunsogo','Oluyole','Ona-Ara','Orelope','Orire','Oyo East','Oyo West','Saki East','Saki West','Surulere'],
  'Plateau':['Barkin Ladi','Bassa','Bokkos','Jos East','Jos North','Jos South','Kanam','Kanke','Langtang North','Langtang South','Mangu','Mikang','Pankshin',"Qua'an Pan",'Riyom','Shendam','Wase'],
  'Rivers':['Abua/Odual','Ahoada East','Ahoada West','Akuku-Toru','Andoni','Asari-Toru','Bonny','Degema','Eleme','Emuoha','Etche','Gokana','Ikwerre','Khana','Obio/Akpor','Ogba/Egbema/Ndoni','Ogu/Bolo','Okrika','Omuma','Opobo/Nkoro','Oyigbo','Port Harcourt','Tai'],
  'Sokoto':['Binji','Bodinga','Dange Shuni','Gada','Goronyo','Gudu','Gwadabawa','Illela','Isa','Kware','Kebbe','Rabah','Sabon Birni','Shagari','Silame','Sokoto North','Sokoto South','Tambuwal','Tangaza','Tureta','Wamako','Wurno','Yabo'],
  'Taraba':['Ardo Kola','Bali','Donga','Gashaka','Gassol','Ibi','Jalingo','Karim Lamido','Kumi','Lau','Sardauna','Takum','Ussa','Wukari','Yorro','Zing'],
  'Yobe':['Bade','Bursari','Damaturu','Fika','Fune','Geidam','Gujba','Gulani','Jakusko','Karasuwa','Machina','Nangere','Nguru','Potiskum','Tarmuwa','Yunusari','Yusufari'],
  'Zamfara':['Anka','Bakura','Birnin Magaji/Kiyaw','Bukkuyum','Bungudu','Gummi','Gusau','Kaura Namoda','Maradun','Maru','Shinkafi','Talata Mafara','Tsafe','Zurmi'],
};

const NIGERIAN_BANKS = [
  'Access Bank','Citibank Nigeria','Ecobank Nigeria','Fidelity Bank',
  'First Bank of Nigeria','First City Monument Bank (FCMB)','Globus Bank',
  'Guaranty Trust Bank (GTBank)','Heritage Bank','Keystone Bank','Kuda Bank',
  'Moniepoint MFB','Opay Digital Services','PalmPay','Parallex Bank',
  'Polaris Bank','Providus Bank','Stanbic IBTC Bank','Standard Chartered Bank',
  'Sterling Bank','SunTrust Bank','Titan Trust Bank','Union Bank of Nigeria',
  'United Bank for Africa (UBA)','Unity Bank','VFD MFB','Wema Bank','Zenith Bank',
];

// ─── Left-panel text per step ─────────────────────────────────────────────────

const PANEL = [
  { eyebrow: 'Step 01 of 04', title: 'Tell us\nwho you are.',    desc: 'We need your basic personal details to create your verified observer profile.' },
  { eyebrow: 'Step 02 of 04', title: 'Where will\nyou observe?', desc: 'Select the state, LGA, ward, and polling unit you will monitor on election day.' },
  { eyebrow: 'Step 03 of 04', title: 'Choose\nyour role.',       desc: 'Eyewitness Reporters are accredited and file reports. Volunteers support monitoring activities.' },
  { eyebrow: 'Step 04 of 04', title: 'Verify your\nidentity.',   desc: 'Upload your Permanent Voters Card to complete accreditation as an Eyewitness Reporter.' },
];

// ─── Top progress bar ────────────────────────────────────────────────────────

function StepProgress({ step }: { step: number }) {
  return <div className="step-progress-bar" data-step={step} aria-hidden="true" />;
}

// ─── Stepper ─────────────────────────────────────────────────────────────────

function Stepper({ active }: { active: number }) {
  const labels = ['Email', 'Biodata', 'Coverage', 'Role'];
  return (
    <div className="flex items-start justify-center gap-0 mb-8 select-none">
      {labels.map((label, i) => {
        const done    = i < active;
        const current = i === active;
        return (
          <div key={label} className="flex items-start">
            {i > 0 && (
              <div className={`step-line ${done ? 'step-line-done' : 'step-line-future'}`} />
            )}
            <div className="flex flex-col items-center gap-2">
              <div className={`step-dot ${done ? 'step-dot-done' : current ? 'step-dot-active' : 'step-dot-future'}`}>
                {done    && <Check size={13} className="text-white" strokeWidth={2.5} />}
                {current && <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />}
              </div>
              <span className={`text-[9px] font-bold tracking-widest uppercase transition-colors ${done || current ? 'step-label-on' : 'step-label-off'}`}>
                {label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Shared form atoms ────────────────────────────────────────────────────────

function Warning() {
  return (
    <div className="reg-warning" role="status">
      <AlertTriangle size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
      Once you proceed to the next stage, changes cannot be reversed — restarting will be required.
    </div>
  );
}

function RegDivider({ label }: { label: string }) {
  return (
    <div className="reg-divider">
      <div className="reg-divider-line" />
      <span className="reg-divider-text">{label}</span>
      <div className="reg-divider-line" />
    </div>
  );
}

function RegLabel({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="reg-label">
      {text}{required && <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>}
    </label>
  );
}

function YesNo({ label, value, onChange }: {
  label: string; value: boolean | null; onChange: (v: boolean) => void;
}) {
  return (
    <div className="py-4 border-b border-default last:border-b-0">
      <p className="text-sm font-medium text-primary mb-3">
        {label}<span className="text-red-500 ml-0.5" aria-hidden="true">*</span>
      </p>
      <div className="flex gap-6">
        {([false, true] as const).map(opt => {
          const sel = value === opt;
          return (
            <label key={String(opt)} className="flex items-center gap-2.5 cursor-pointer select-none">
              <button
                type="button"
                aria-pressed={sel}
                onClick={() => onChange(opt)}
                className={`radio-opt ${sel ? 'radio-opt-on' : 'radio-opt-off'}`}
              >
                {sel && <div className="w-2 h-2 rounded-full bg-white" />}
              </button>
              <span className={`text-sm font-medium transition-colors ${sel ? 'text-accent' : 'text-secondary'}`}>
                {opt ? 'Yes' : 'No'}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function StyledSelect({ value, onChange, disabled, placeholder, children }: {
  value: string; onChange: (v: string) => void;
  disabled?: boolean; placeholder?: string; children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        className={`input-field appearance-none cursor-pointer pr-9 disabled:cursor-not-allowed disabled:opacity-50 ${value ? 'text-primary' : 'text-muted'}`}
      >
        <option value="" disabled>{placeholder ?? '--'}</option>
        {children}
      </select>
      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted" aria-hidden="true" />
    </div>
  );
}

function UploadBox({ label, required, preview, onFile, onClear }: {
  label: string; required?: boolean; preview: string;
  onFile: (f: File) => void; onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex-1 min-w-0">
      <RegLabel text={label} required={required} />
      <div
        className={`upload-dropzone ${preview ? 'upload-dropzone-filled' : 'upload-dropzone-empty'}`}
        onClick={() => !preview && ref.current?.click()}
        role={preview ? undefined : 'button'}
        aria-label={preview ? undefined : `Upload ${label} of PVC`}
        tabIndex={preview ? undefined : 0}
        onKeyDown={e => { if (!preview && (e.key === 'Enter' || e.key === ' ')) ref.current?.click(); }}
      >
        {preview ? (
          <>
            <img src={preview} alt={`PVC ${label}`} className="w-full h-40 object-cover" />
            <button
              type="button"
              aria-label={`Remove ${label} image`}
              onClick={e => { e.stopPropagation(); onClear(); }}
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-md transition-colors"
            >
              <X size={12} className="text-white" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-glow flex items-center justify-center">
              <Upload size={20} className="text-accent upload-bounce-icon" aria-hidden="true" />
            </div>
            <div className="text-center px-4">
              <p className="text-sm">
                <span className="font-semibold text-accent">Click to upload</span>
                <span className="text-muted"> or drag and drop</span>
              </p>
              <p className="text-xs text-muted mt-0.5">JPG and PNG formats only • Max. 5MB</p>
            </div>
            <button
              type="button"
              className="btn-primary py-2 px-5 text-xs"
              onClick={() => ref.current?.click()}
            >
              Browse
            </button>
          </>
        )}
        <input
          ref={ref}
          type="file"
          accept="image/jpg,image/jpeg,image/png"
          className="sr-only"
          onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }}
        />
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function EyewitnessVolunteerBiodataPage() {
  const router        = useRouter();
  const prefillEmail  = 'offsegun@gmail.com';

  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'eyewitness' | 'volunteer' | ''>('');

  // Step 1 — personal
  const [photoUrl,  setPhotoUrl]  = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [gender,    setGender]    = useState('');
  const [dob,       setDob]       = useState('');
  const photoRef = useRef<HTMLInputElement>(null);

  // Step 2 — coverage
  const [stateVal,    setStateVal]    = useState('');
  const [lga,         setLga]         = useState('');
  const [ward,        setWard]        = useState('');
  const [pollingUnit, setPollingUnit] = useState('');
  const [isVoter,     setIsVoter]     = useState<boolean | null>(null);
  const [isPartyMbr,  setIsPartyMbr]  = useState<boolean | null>(null);
  const [isWitness,   setIsWitness]   = useState<boolean | null>(null);
  const [isSurvey,    setIsSurvey]    = useState<boolean | null>(null);

  // Step 4 — verify
  const [pvcFront,    setPvcFront]    = useState('');
  const [pvcBack,     setPvcBack]     = useState('');
  const [phone,       setPhone]       = useState('');
  const [bankName,    setBankName]    = useState('');
  const [accountNum,  setAccountNum]  = useState('');
  const [accountName, setAccountName] = useState('');

  const lgaOptions  = LGAS[stateVal] ?? [];
  const readFile    = (f: File) => URL.createObjectURL(f);
  const next        = (n: number) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const stepperIdx  = step === 1 ? 1 : step === 2 ? 2 : 3;
  const panelInfo   = PANEL[step - 1] ?? PANEL[0];

  const pageTitle =
    step === 1 ? 'Fill in your biodata.'
    : step === 2 ? 'Coverage details.'
    : step === 3 ? 'Select your role.'
    : 'Verify yourself, become an eyewitness reporter.';

  return (
    <div className="min-h-screen flex bg-page">
      <StepProgress step={step} />

      {/* ── Left panel ── */}
      <aside
        className="hidden lg:flex lg:w-[42%] xl:w-[38%] flex-col justify-between relative overflow-hidden shrink-0 cta-section grain"
        aria-hidden="true"
      >
        <div className="reg-hero-photo" />
        <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
        <div className="reg-glow-orb" />

        <div className="relative flex flex-col justify-between h-full p-10 xl:p-14 z-10">

          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent)] flex items-center justify-center">
              <Eye size={14} className="text-white" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold cta-subtext">NGElectionPolls</span>
          </div>

          {/* Step content */}
          <div key={step} className="animate-panel-enter">
            <span className="cta-badge mb-6 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
              {panelInfo.eyebrow}
            </span>

            <h2
              className="cta-heading font-display text-4xl xl:text-5xl font-bold leading-[1.05] mb-5 whitespace-pre-line tracking-display"
            >
              {panelInfo.title}
            </h2>
            <p className="cta-subtext text-sm leading-relaxed mb-12 max-w-[300px]">
              {panelInfo.desc}
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[['150K+','Eyewitnesses'],['176K+','Polling Units'],['37','States + FCT']].map(([n,l]) => (
                <div key={l} className="stat-card stat-card-enter rounded-2xl p-4 text-center">
                  <div className="font-data text-xl font-semibold text-[#4ade80]">{n}</div>
                  <div className="cta-subtext text-[10px] mt-0.5 uppercase tracking-wider">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* ── Right panel ── */}
      <main className="flex-1 overflow-y-auto min-h-screen bg-page">
        <div className="max-w-[520px] mx-auto px-5 sm:px-8 py-10 sm:py-14">

          {/* Mobile badge */}
          <div className="lg:hidden mb-5">
            <span className="badge-green">{panelInfo.eyebrow}</span>
          </div>

          {/* Page title */}
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-8 tracking-display">
            {pageTitle}
          </h1>

          <Stepper active={stepperIdx} />
          <Warning />

          {/* ══ STEP 1: Biodata ══════════════════════════════════════════════ */}
          {step === 1 && (
            <form onSubmit={e => { e.preventDefault(); next(2); }} className="space-y-5 stagger-children animate-step-enter" noValidate>

              {/* Profile photo */}
              <div className="flex flex-col items-center gap-2.5 pb-2">
                <button
                  type="button"
                  className="photo-avatar-btn"
                  aria-label="Upload profile photo"
                  onClick={() => photoRef.current?.click()}
                >
                  {photoUrl
                    ? <img src={photoUrl} alt="Your profile" className="w-full h-full object-cover" />
                    : (
                      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                        <circle cx="20" cy="13" r="7" stroke="#fff" strokeWidth="1.5" />
                        <path d="M6 38c0-7.7 6.3-14 14-14s14 6.3 14 14" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
                        <circle cx="30" cy="30" r="7" fill="rgba(0,0,0,0.3)" stroke="#fff" strokeWidth="1.5" />
                        <path d="M30 27v6M27 30h6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    )
                  }
                </button>
                <button type="button" onClick={() => photoRef.current?.click()}
                  className="flex items-center gap-1.5 text-sm font-semibold text-accent hover:opacity-75 transition-opacity">
                  <Camera size={13} aria-hidden="true" />
                  {photoUrl ? 'Change photo' : 'Add profile photo'}
                </button>
                <input ref={photoRef} type="file" accept="image/*" className="sr-only"
                  aria-label="Upload profile photo"
                  onChange={e => { const f = e.target.files?.[0]; if (f) setPhotoUrl(readFile(f)); }} />
              </div>

              <RegDivider label="Personal Information" />

              {/* Email — readonly */}
              <div>
                <RegLabel text="Email Address" />
                <div className="relative">
                  <input
                    type="email"
                    value={prefillEmail}
                    readOnly
                    aria-label="Email address (pre-filled, read only)"
                    className="input-field input-readonly pr-11"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-glow flex items-center justify-center">
                    <Check size={11} className="text-accent" strokeWidth={2.5} aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* First + Last name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RegLabel text="First Name" required />
                  <input type="text" placeholder="First Name" value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    required autoComplete="given-name" className="input-field" />
                </div>
                <div>
                  <RegLabel text="Last Name" required />
                  <input type="text" placeholder="Last Name" value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    required autoComplete="family-name" className="input-field" />
                </div>
              </div>

              {/* Gender + DOB */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RegLabel text="Gender" required />
                  <StyledSelect value={gender} onChange={setGender} placeholder="Select Gender">
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not">Prefer not to say</option>
                  </StyledSelect>
                </div>
                <div>
                  <RegLabel text="Date of Birth" required />
                  <input type="date" value={dob} onChange={e => setDob(e.target.value)}
                    required aria-label="Date of Birth"
                    className={`input-field ${dob ? 'text-primary' : 'text-muted'}`} />
                </div>
              </div>

              <button type="submit" className="btn-primary w-full justify-center py-3.5 text-sm mt-2">
                Proceed to Coverage Details <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          )}

          {/* ══ STEP 2: Coverage ═════════════════════════════════════════════ */}
          {step === 2 && (
            <form onSubmit={e => { e.preventDefault(); next(3); }} className="space-y-4 stagger-children animate-step-enter" noValidate>

              <RegDivider label="Location" />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RegLabel text="State" required />
                  <StyledSelect value={stateVal} onChange={v => { setStateVal(v); setLga(''); setWard(''); setPollingUnit(''); }}>
                    {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </StyledSelect>
                </div>
                <div>
                  <RegLabel text="LGA" required />
                  <StyledSelect value={lga} onChange={v => { setLga(v); setWard(''); setPollingUnit(''); }} disabled={!stateVal}>
                    {lgaOptions.map(l => <option key={l} value={l}>{l}</option>)}
                  </StyledSelect>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RegLabel text="Ward" required />
                  <StyledSelect value={ward} onChange={v => { setWard(v); setPollingUnit(''); }} disabled={!lga}>
                    {lga && ['Ward 1','Ward 2','Ward 3','Ward 4','Ward 5','Ward 6','Ward 7','Ward 8','Ward 9','Ward 10']
                      .map(w => <option key={w} value={w}>{w}</option>)}
                  </StyledSelect>
                </div>
                <div>
                  <RegLabel text="Polling Unit" required />
                  <StyledSelect value={pollingUnit} onChange={setPollingUnit} disabled={!ward}>
                    {ward && ['PU 001','PU 002','PU 003','PU 004','PU 005','PU 006']
                      .map(p => <option key={p} value={p}>{p}</option>)}
                  </StyledSelect>
                </div>
              </div>

              <RegDivider label="Civic Information" />

              <div className="card px-5 py-1">
                <YesNo label="Are you a registered voter?" value={isVoter} onChange={setIsVoter} />
                <YesNo label="Are you a member of a political party?" value={isPartyMbr} onChange={setIsPartyMbr} />
                <YesNo label="If needed, would you be ready to be an election witness in a court of law?" value={isWitness} onChange={setIsWitness} />
                <YesNo label="Besides polling unit monitoring, would you be open to our online political/electoral/economic data surveys?" value={isSurvey} onChange={setIsSurvey} />
              </div>

              <button type="submit" className="btn-primary w-full justify-center py-3.5 text-sm mt-2">
                Proceed to Select Role <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          )}

          {/* ══ STEP 3: Role Selection ════════════════════════════════════════ */}
          {step === 3 && (
            <div className="space-y-6 stagger-children animate-step-enter">
              <p className="text-sm text-secondary leading-relaxed">
                There are two important roles available, Eyewitness Reporters and Volunteers.
              </p>

              <div>
                <RegLabel text="Verification Level" required />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">

                  {/* Volunteer */}
                  <button
                    type="button"
                    onClick={() => setRole('volunteer')}
                    aria-pressed={role === 'volunteer'}
                    className={`role-card text-left ${role === 'volunteer' ? 'selected' : ''}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="role-icon-box">
                        <HandHeart size={26} className="text-accent" aria-hidden="true" />
                      </div>
                      <div className={`role-radio ${role === 'volunteer' ? 'role-radio-on' : 'role-radio-off'}`}>
                        {role === 'volunteer' && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </div>
                    <p className="font-semibold text-primary mb-2">Volunteer</p>
                    <p className="text-xs text-secondary leading-relaxed">
                      Volunteers ensure polling unit accuracy by cross-checking observer data.
                      They monitor and appraise election activities on and off the platform,
                      and may act as ordinary bystanders or onlookers.
                    </p>
                  </button>

                  {/* Eyewitness Reporter */}
                  <button
                    type="button"
                    onClick={() => setRole('eyewitness')}
                    aria-pressed={role === 'eyewitness'}
                    className={`role-card text-left ${role === 'eyewitness' ? 'selected' : ''}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="role-icon-box">
                        <Eye size={26} className="text-accent" aria-hidden="true" />
                      </div>
                      <div className={`role-radio ${role === 'eyewitness' ? 'role-radio-on' : 'role-radio-off'}`}>
                        {role === 'eyewitness' && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </div>
                    <p className="font-semibold text-primary mb-2">Eyewitness Reporter</p>
                    <p className="text-xs text-secondary leading-relaxed">
                      A platform-accredited individual physically present at their assigned polling unit.
                      They credibly report results, incidents, and irregularities in real time.
                      Submissions undergo detailed review and appraisal.
                    </p>
                  </button>
                </div>
              </div>

              {/* Accreditation notice */}
              <div className="pvc-alert" role="note">
                <AlertTriangle size={14} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-red-700 dark:text-red-400 font-medium">
                  Anyone can be an accredited eyewitness reporter but only one is accredited per polling unit.
                  A valid PVC is required to become an accredited Eyewitness Reporter.
                </p>
              </div>

              <button
                type="button"
                disabled={!role}
                onClick={() => { if (!role) return; role === 'volunteer' ? router.push('/login') : next(4); }}
                className="btn-primary w-full justify-center py-3.5 text-sm mt-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
              >
                Create Account <Check size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* ══ STEP 4: Verify (Eyewitness Reporter only) ═══════════════════════ */}
          {step === 4 && (
            <form onSubmit={e => {
              e.preventDefault();
              recordReporterOnboarded({
                name: [firstName, lastName].filter(Boolean).join(' ').trim() || undefined,
                state: stateVal || undefined,
              });
              router.push('/login');
            }} className="space-y-6 stagger-children animate-step-enter" noValidate>

              <div>
                <p className="font-semibold text-primary mb-1">
                  Upload your Permanent Voters Card (PVC)
                </p>
                <p className="text-sm text-secondary mb-4">
                  Ensure to attach the front and back image(s) of your Permanent Voters Card (PVC).
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <UploadBox label="Front" required preview={pvcFront}
                    onFile={f => setPvcFront(readFile(f))} onClear={() => setPvcFront('')} />
                  <UploadBox label="Back" preview={pvcBack}
                    onFile={f => setPvcBack(readFile(f))} onClear={() => setPvcBack('')} />
                </div>
              </div>

              <RegDivider label="Phone Number" />

              <div>
                <RegLabel text="Phone Number" required />
                <div className="phone-field">
                  <div className="phone-prefix">
                    <span className="text-base leading-none" role="img" aria-label="Nigeria">🇳🇬</span>
                    <span className="text-sm font-semibold text-muted">+234</span>
                  </div>
                  <input
                    type="tel"
                    placeholder="802 000 0000"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                    autoComplete="tel"
                    className="flex-1 px-4 py-3 text-sm outline-none bg-transparent text-primary placeholder:text-muted"
                  />
                  {phone.replace(/\D/g,'').length >= 10 && (
                    <div className="flex items-center pr-3">
                      <div className="w-5 h-5 rounded-full bg-glow flex items-center justify-center">
                        <Check size={11} className="text-accent" strokeWidth={2.5} aria-hidden="true" />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <RegDivider label="Bank Details (Optional)" />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RegLabel text="Bank Name" />
                  <StyledSelect value={bankName} onChange={setBankName} placeholder="--">
                    {NIGERIAN_BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                  </StyledSelect>
                </div>
                <div>
                  <RegLabel text="Account Number" />
                  <input type="text" placeholder="Enter account number" maxLength={10}
                    value={accountNum}
                    onChange={e => setAccountNum(e.target.value.replace(/\D/g,''))}
                    autoComplete="off" className="input-field" />
                </div>
              </div>

              <div>
                <RegLabel text="Account Name" />
                <input type="text" placeholder="Enter account name"
                  value={accountName} onChange={e => setAccountName(e.target.value)}
                  className="input-field" />
              </div>

              <button type="submit" className="btn-primary w-full justify-center py-3.5 text-sm mt-2">
                Create Account <Check size={16} aria-hidden="true" />
              </button>
            </form>
          )}

        </div>
      </main>
    </div>
  );
}