import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createGovernanceUnit, createGovernanceUnitType, updateGovernanceUnit, updateGovernanceUnitType } from "./actions";

type UnitType={id:string;code:string;label:string;plural_label:string|null;description:string|null;allows_children:boolean;sort_order:number;is_active:boolean};
type Unit={id:string;parent_unit_id:string|null;unit_type:string;name:string;code:string|null;description:string|null;status:string;created_at:string};
const field="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const button="rounded-xl bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800";
const messages:Record<string,string>={
 "type-created":"Governance unit type created.","type-updated":"Governance unit type updated.",
 "unit-created":"Governance unit created.","unit-updated":"Governance unit updated.",
 "duplicate-type":"That unit type code is already in use.","duplicate-unit":"That unit code is already in use.",
 "invalid-type":"Check the unit type details.","invalid-unit":"Check the governance unit details.",
 "invalid-unit-type":"Select an active governance unit type.","invalid-parent":"Select an active parent unit in this authority.",
 "parent-cannot-have-children":"The selected parent unit type does not allow child units.",
 "type-has-active-children":"This unit type is still used by a parent with active child units. Resolve the hierarchy before changing this rule.",
 "stale-type":"Another administrator changed this unit type. Refresh before updating it.",
 "not-found":"The selected record could not be found in this authority.",
 "unit-has-active-children":"This unit has active child units. Move or deactivate them before closing this unit.",
 "unit-has-active-officials":"This unit still has active official memberships. Reassign or end those memberships first.",
 "stale-unit":"Another administrator changed this unit. Refresh the page before updating it.",
 "unavailable":"The request could not be completed. Refresh and try again."
};

export default async function GovernanceStructurePage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const supabase=await createClient(),authorityId=access.membership.authority_id;
 const [typeResult,unitResult]=await Promise.all([
  supabase.schema("makgotla").from("governance_unit_types").select("id,code,label,plural_label,description,allows_children,sort_order,is_active").eq("authority_id",authorityId).order("sort_order").order("label").limit(500),
  supabase.schema("makgotla").from("governance_units").select("id,parent_unit_id,unit_type,name,code,description,status,created_at").eq("authority_id",authorityId).order("name").limit(2000)
 ]);
 const types=(typeResult.data??[]) as UnitType[],units=(unitResult.data??[]) as Unit[];
 const failed=Boolean(typeResult.error||unitResult.error),typeMap=new Map(types.map(t=>[t.code,t]));
 const unitMap=new Map(units.map(u=>[u.id,u]));
 const params=await searchParams,message=params.status?messages[params.status]:undefined;
 const activeTypes=types.filter(t=>t.is_active),activeUnits=units.filter(u=>u.status==="active");
 const parentOptions=activeUnits.filter(u=>typeMap.get(u.unit_type)?.allows_children);
 const activeCount=units.filter(u=>u.status==="active").length;
 const unitTypeName=(code:string)=>typeMap.get(code)?.label??code.replaceAll("_"," ");
 return <main className="min-h-screen bg-[#f7f6f1]">
  <header className="border-b border-stone-200 bg-white">
   <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
    <div><Link href="/official" className="text-sm font-semibold text-forest-800 hover:underline">← Official workspace</Link><p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Core platform administration</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-forest-950">Governance structure</h1><p className="mt-1 text-sm text-stone-500">Configure the authority&apos;s own organisational vocabulary and hierarchy.</p></div>
    <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:inline-flex">Authority scoped</span>
   </div>
  </header>
  <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
   {message?<div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div>:null}
   {failed?<div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Governance structure data could not be loaded. Your records have not been changed. Refresh to try again.</div>:null}
   <section className="grid gap-4 sm:grid-cols-3">
    <div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Unit types</p><p className="mt-2 text-3xl font-semibold text-forest-950">{types.length}</p><p className="mt-1 text-xs text-stone-500">{activeTypes.length} active</p></div>
    <div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Governance units</p><p className="mt-2 text-3xl font-semibold text-forest-950">{units.length}</p><p className="mt-1 text-xs text-stone-500">{activeCount} active</p></div>
    <div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Hierarchy</p><p className="mt-2 text-3xl font-semibold text-forest-950">{units.filter(u=>u.parent_unit_id===null).length}</p><p className="mt-1 text-xs text-stone-500">Top-level units</p></div>
   </section>
   <section className="grid gap-6 xl:grid-cols-2">
    <div className="rounded-2xl border border-stone-200 bg-white p-6">
     <div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Create a unit type</h2><p className="mt-1 text-sm text-stone-500">Define local labels such as village, ward, kgosi&apos;s council or another authority-specific structure.</p></div>
     <form action={createGovernanceUnitType} className="grid gap-4 sm:grid-cols-2">
      <div><label className={label} htmlFor="type-code">Code</label><input id="type-code" name="code" required maxLength={64} placeholder="e.g. village" className={field}/></div>
      <div><label className={label} htmlFor="type-label">Display label</label><input id="type-label" name="label" required minLength={2} maxLength={120} placeholder="e.g. Village" className={field}/></div>
      <div><label className={label} htmlFor="type-plural">Plural label</label><input id="type-plural" name="pluralLabel" maxLength={120} placeholder="e.g. Villages" className={field}/></div>
      <div><label className={label} htmlFor="type-order">Display order</label><input id="type-order" name="sortOrder" type="number" min={0} max={10000} defaultValue={100} className={field}/></div>
      <div className="sm:col-span-2"><label className={label} htmlFor="type-description">Description</label><textarea id="type-description" name="description" rows={2} maxLength={2000} className={field}/></div>
      <label className="flex items-center gap-2 text-sm text-stone-700 sm:col-span-2"><input type="checkbox" name="allowsChildren" className="h-4 w-4 rounded border-stone-300"/> This type may contain child units</label>
      <div className="sm:col-span-2"><button className={button}>Create unit type</button></div>
     </form>
    </div>
    <div className="rounded-2xl border border-stone-200 bg-white p-6">
     <div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Create a governance unit</h2><p className="mt-1 text-sm text-stone-500">Place a unit within the hierarchy. Parent and child relationships remain within this authority.</p></div>
     {activeTypes.length===0?<p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Create an active unit type before adding governance units.</p>:<form action={createGovernanceUnit} className="grid gap-4 sm:grid-cols-2">
      <div><label className={label} htmlFor="unit-name">Unit name</label><input id="unit-name" name="name" required minLength={2} maxLength={160} className={field}/></div>
      <div><label className={label} htmlFor="unit-type">Unit type</label><select id="unit-type" name="unitType" required className={field}><option value="">Select a type</option>{activeTypes.map(t=><option key={t.id} value={t.code}>{t.label}</option>)}</select></div>
      <div><label className={label} htmlFor="unit-code">Reference code (optional)</label><input id="unit-code" name="code" maxLength={40} placeholder="e.g. VIL-001" className={field}/></div>
      <div><label className={label} htmlFor="unit-parent">Parent unit (optional)</label><select id="unit-parent" name="parentUnitId" className={field}><option value="">Top-level unit</option>{parentOptions.map(u=><option key={u.id} value={u.id}>{u.name} · {unitTypeName(u.unit_type)}</option>)}</select></div>
      <div className="sm:col-span-2"><label className={label} htmlFor="unit-description">Description</label><textarea id="unit-description" name="description" rows={2} maxLength={2000} className={field}/></div>
      <div className="sm:col-span-2"><button className={button}>Create governance unit</button></div>
     </form>}
    </div>
   </section>
   <section className="rounded-2xl border border-stone-200 bg-white p-6">
    <div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Governance hierarchy</h2><p className="mt-1 text-sm text-stone-500">Existing records are preserved. Unit type and parent are fixed after creation; change labels and status without breaking historical references.</p></div>
    {units.length===0?<p className="rounded-xl bg-stone-50 p-5 text-sm text-stone-600">No governance units have been configured for this authority yet.</p>:<div className="space-y-3">{units.map(unit=>{
     const parent=unit.parent_unit_id?unitMap.get(unit.parent_unit_id):null;
     return <article key={unit.id} className="rounded-xl border border-stone-200 p-4">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
       <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-forest-950">{unit.name}</h3><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-700">{unitTypeName(unit.unit_type)}</span><span className={"rounded-full px-2.5 py-1 text-xs capitalize "+(unit.status==="active"?"bg-emerald-50 text-emerald-800":"bg-stone-100 text-stone-600")}>{unit.status}</span></div><p className="mt-1 text-xs text-stone-500">{unit.code?unit.code+" · ":""}{parent?"Under "+parent.name:"Top-level unit"}</p>{unit.description?<p className="mt-2 max-w-3xl text-sm text-stone-600">{unit.description}</p>:null}</div>
       <form action={updateGovernanceUnit} className="grid min-w-0 gap-2 sm:grid-cols-2 lg:w-[520px]">
        <input type="hidden" name="unitId" value={unit.id}/><input type="hidden" name="expectedStatus" value={unit.status}/>
        <div><label className={label} htmlFor={"name-"+unit.id}>Name</label><input id={"name-"+unit.id} name="name" required minLength={2} maxLength={160} defaultValue={unit.name} className={field}/></div>
        <div><label className={label} htmlFor={"status-"+unit.id}>Status</label><select id={"status-"+unit.id} name="status" defaultValue={unit.status} className={field}><option value="active">Active</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select></div>
        <div className="sm:col-span-2"><label className={label} htmlFor={"description-"+unit.id}>Description</label><input id={"description-"+unit.id} name="description" maxLength={2000} defaultValue={unit.description??""} className={field}/></div>
        <div className="sm:col-span-2"><button className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-forest-900 hover:bg-stone-50">Save unit</button></div>
       </form>
      </div>
     </article>;
    })}</div>}
   </section>
   <section className="rounded-2xl border border-stone-200 bg-white p-6">
    <div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Unit type catalogue</h2><p className="mt-1 text-sm text-stone-500">Change the labels and nesting rules for future configuration. Existing unit codes remain stable.</p></div>
    {types.length===0?<p className="rounded-xl bg-stone-50 p-5 text-sm text-stone-600">No unit types configured.</p>:<div className="grid gap-4 xl:grid-cols-2">{types.map(type=><article key={type.id} className="rounded-xl border border-stone-200 p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-forest-950">{type.label}</h3><p className="text-xs text-stone-500">{type.code} · {type.allows_children?"Allows child units":"No child units"}</p></div><span className={"rounded-full px-2.5 py-1 text-xs "+(type.is_active?"bg-emerald-50 text-emerald-800":"bg-stone-100 text-stone-600")}>{type.is_active?"Active":"Inactive"}</span></div><form action={updateGovernanceUnitType} className="grid gap-3 sm:grid-cols-2"><input type="hidden" name="typeId" value={type.id}/><div><label className={label} htmlFor={"label-"+type.id}>Display label</label><input id={"label-"+type.id} name="label" required minLength={2} maxLength={120} defaultValue={type.label} className={field}/></div><div><label className={label} htmlFor={"plural-"+type.id}>Plural label</label><input id={"plural-"+type.id} name="pluralLabel" maxLength={120} defaultValue={type.plural_label??""} className={field}/></div><div><label className={label} htmlFor={"order-"+type.id}>Display order</label><input id={"order-"+type.id} name="sortOrder" type="number" min={0} max={10000} defaultValue={type.sort_order} className={field}/></div><label className="flex items-center gap-2 self-end text-sm text-stone-700"><input type="checkbox" name="allowsChildren" defaultChecked={type.allows_children} className="h-4 w-4 rounded border-stone-300"/> Allows child units</label><div className="sm:col-span-2"><label className={label} htmlFor={"desc-"+type.id}>Description</label><textarea id={"desc-"+type.id} name="description" rows={2} maxLength={2000} defaultValue={type.description??""} className={field}/></div><div className="flex flex-wrap items-center gap-3 sm:col-span-2"><select name="isActive" defaultValue={type.is_active?"true":"false"} className={field+" sm:max-w-40"}><option value="true">Active</option><option value="false">Inactive</option></select><button className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-forest-900 hover:bg-stone-50">Save type</button></div></form></article>)}</div>}
   </section>
   <p className="text-xs leading-6 text-stone-500">Changes are recorded in the authority audit history. Deletion is intentionally unavailable so historical appointments, applications and membership records remain referentially intact.</p>
  </div>
 </main>;
}
