'use client'
import React, { useEffect, useRef, useState } from 'react'
import SignatureCanvas from 'react-signature-canvas'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

const STORAGE_KEY = 'inspecciones_pesados_web_v1'

const TIPOS_VEHICULO = ['Tracto camión', 'Camión rígido', 'Doble troque', 'Sencillo', 'Remolque']
const TIPOS_CARROCERIA = ['Planchón', 'Cama-baja', 'Cama-alta', 'Cama-cuna', 'Carrocería', 'Vacío']

const SECCIONES = [
  { id: 'documentos', titulo: 'Documentos', items: [
    'SOAT vigente (cabezote)',
    'SOAT vigente (remolque)',
    'Tecnomecánica vigente (cabezote)',
    'Tecnomecánica vigente (remolque)',
    'Póliza de responsabilidad civil',
    'Licencia de conducción vigente',
    'Tarjeta de propiedad (cabezote)',
    'Tarjeta de propiedad (remolque)'
  ]},
  { id: 'conductor', titulo: 'Conductor – habilitaciones', items: [
    'Licencia categoría adecuada',
    'Restricciones de licencia cumplidas',
    'Certificado manejo de sustancias peligrosas (si aplica)',
    'Exámenes médicos al día',
    'Carné de vacunas (si aplica)'
  ]},
  { id: 'cabina', titulo: 'Cabina y seguridad', items: [
    'Cabina en buen estado',
    'Indicadores/tablero funcionales',
    'Aire acondicionado',
    'Espejos',
    'Cinturones de seguridad',
    'Cojinería y sillas',
    'Puertas',
    'Radio/comunicación'
  ]},
  { id: 'sistemas', titulo: 'Sistemas mecánicos y eléctricos', items: [
    'Motor (enciende, apaga, sin fugas)',
    'Frenos',
    'Dirección',
    'Suspensión',
    'Luces altas/bajas',
    'Direccionales',
    'Stop y reversa',
    'Pito'
  ]},
  { id: 'seguridad', titulo: 'Elementos de seguridad', items: [
    'Extintor con carga vigente',
    'Botiquín completo',
    'Triángulos de seguridad',
    'Conos / señalización',
    'Kit de carretera'
  ]},
  { id: 'llantas', titulo: 'Llantas', items: [
    'Presión adecuada (todas)',
    'Labrado > 3 mm (todas)',
    'Estado general (sin cortes/abultamientos)',
    'Repuesto'
  ]},
  { id: 'fluidos', titulo: 'Fluidos', items: [
    'Aceite motor',
    'Refrigerante',
    'Líquido de frenos',
    'Líquido limpiaparabrisas'
  ]},
  { id: 'accesorios', titulo: 'Accesorios / adicionales', items: [
    'GPS (si aplica)',
    'Tanques de combustible (sin abolladuras, con tapas y limpios)',
    'Macro (si aplica)'
  ]},
]

const OPCIONES_ESTADO = [
  { key: 'ok', label: 'OK' },
  { key: 'nok', label: 'No OK' },
  { key: 'na', label: 'N/A' },
]

const todayISO = () => new Date().toISOString().slice(0,10)

const saveInspection = (record) => {
  const raw = localStorage.getItem(STORAGE_KEY)
  const arr = raw ? JSON.parse(raw) : []
  arr.unshift(record)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr))
}
const listInspections = () => {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : []
}
const removeInspectionAt = (idx) => {
  const raw = localStorage.getItem(STORAGE_KEY)
  const arr = raw ? JSON.parse(raw) : []
  arr.splice(idx,1)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr))
}

function Tag({ children }) {
  return <span style={{ display:'inline-block', background:'#eef2ff', padding:'6px 10px', borderRadius:999, fontWeight:600, color:'#3730a3', margin:'8px 0' }}>{children}</span>
}
function PillToggle({ value, onChange }) {
  return (
    <div style={{ display:'flex', gap:8 }}>
      {OPCIONES_ESTADO.map(opt => (
        <button key={opt.key} onClick={() => onChange(opt.key)} style={{ padding:'8px 12px', borderRadius:999, border:'1px solid', borderColor: value===opt.key ? '#111827' : '#e5e7eb', background:'#fff', cursor:'pointer' }}>
          <strong style={{ fontWeight: value===opt.key ? 700 : 400 }}>{opt.label}</strong>
        </button>
      ))}
    </div>
  )
}
function ItemRow({ nombre, estado, setEstado, observacion, setObservacion }) {
  return (
    <div style={{ padding:'10px 0', borderBottom:'1px solid #f3f4f6' }}>
      <div style={{ fontSize:16, fontWeight:600 }}>{nombre}</div>
      <div style={{ height:8 }} />
      <PillToggle value={estado} onChange={setEstado} />
      <div style={{ height:8 }} />
      <input placeholder="Observación (opcional)" value={observacion} onChange={e=>setObservacion(e.target.value)} style={{ width:'100%', border:'1px solid #e5e7eb', borderRadius:10, padding:10 }} />
    </div>
  )
}
function Field({ label, value, onChange, placeholder, type='text', suggestions=[] }) {
  return (
    <div style={{ margin:'8px 0' }}>
      <div style={{ fontWeight:600, marginBottom:6 }}>{label}</div>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder || `Ingresa ${label.toLowerCase()}`} style={{ width:'100%', border:'1px solid #e5e7eb', borderRadius:10, padding:10 }} />
      {suggestions?.length ? (
        <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:6 }}>
          {suggestions.map(s => (
            <button key={s} onClick={()=>onChange(s)} style={{ padding:'6px 10px', borderRadius:999, border:'1px solid #e5e7eb', background:'#fff', cursor:'pointer' }}>{s}</button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
function KeyVal({ k, v }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', padding:'6px 0' }}>
      <span style={{ color:'#6b7280' }}>{k}</span>
      <strong>{v || '—'}</strong>
    </div>
  )
}

function Home({ goNueva, goDetalle }) {
  const [items, setItems] = useState([])
  useEffect(() => { setItems(listInspections()) }, [])
  const onDelete = (idx) => { removeInspectionAt(idx); setItems(listInspections()) }
  return (
    <div style={{ maxWidth:960, margin:'0 auto' }}>
      <div style={{ padding:16, borderBottom:'1px solid #f3f4f6' }}>
        <div style={{ fontSize:22, fontWeight:800 }}>Inspecciones – INSPECCIÓN INICIAL VEHÍCULO PESADO</div>
        <div style={{ color:'#6b7280' }}>Inicial • Con firma del conductor</div>
      </div>
      <div style={{ padding:16 }}>
        <button onClick={goNueva} style={{ background:'#111827', color:'#fff', padding:12, borderRadius:12, border:'none', cursor:'pointer' }}>+ Nueva inspección</button>
      </div>
      <div style={{ padding:'0 16px 40px' }}>
        {items.length === 0 ? (
          <div style={{ color:'#6b7280' }}>No hay registros aún.</div>
        ) : items.map((item, index) => (
          <div key={index} style={{ padding:14, border:'1px solid #e5e7eb', borderRadius:12, marginBottom:12 }}>
            <div style={{ fontWeight:700 }}>{item.placa} • {item.fecha}</div>
            <div style={{ color:'#6b7280' }}>{item.conductor} • {item.apto ? 'APTO' : 'NO APTO'}</div>
            <div style={{ height:10 }} />
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={()=>goDetalle(index)} style={{ padding:10, border:'1px solid #e5e7eb', borderRadius:10, background:'#fff', cursor:'pointer' }}>Ver</button>
              <button onClick={()=>onDelete(index)} style={{ padding:10, border:'1px solid #ef4444', color:'#ef4444', borderRadius:10, background:'#fff', cursor:'pointer' }}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Nueva({ goHome, goDetalle }) {
  const [fecha, setFecha] = useState(todayISO())
  const [sede, setSede] = useState('')
  const [conductor, setConductor] = useState('')
  const [cc, setCc] = useState('')
  const [placa, setPlaca] = useState('')
  const [placaRemolque, setPlacaRemolque] = useState('')
  const [marca, setMarca] = useState('')
  const [linea, setLinea] = useState('')
  const [modelo, setModelo] = useState('')
  const [tipoVeh, setTipoVeh] = useState('')
  const [carroceria, setCarroceria] = useState('')
  const [odometro, setOdometro] = useState('')

  const [checks, setChecks] = useState(() => {
    const init = {}
    SECCIONES.forEach(sec => { init[sec.id] = sec.items.map(n => ({ nombre:n, estado:'ok', observacion:'' })) })
    return init
  })

  const [observaciones, setObservaciones] = useState('')
  const [fotos, setFotos] = useState([])
  const [apto, setApto] = useState(true)

  const sigRef = useRef(null)
  const [firmaDataURL, setFirmaDataURL] = useState(null)
  const limpiarFirma = () => { sigRef.current?.clear(); setFirmaDataURL(null) }
  const guardarFirma = () => {
    if (!sigRef.current) return
    const data = sigRef.current.getTrimmedCanvas().toDataURL('image/png')
    setFirmaDataURL(data)
  }

  const onFotosChange = async (e) => {
    const files = Array.from(e.target.files || [])
    const readers = await Promise.all(files.map(file => new Promise(res => {
      const fr = new FileReader()
      fr.onload = () => res(fr.result)
      fr.readAsDataURL(file)
    })))
    setFotos(prev => [...prev, ...readers])
    e.target.value = ''
  }

  const setEstadoItem = (secId, idx, val) => setChecks(p => ({ ...p, [secId]: p[secId].map((it, i)=> i===idx ? { ...it, estado: val } : it) }))
  const setObsItem = (secId, idx, val) => setChecks(p => ({ ...p, [secId]: p[secId].map((it, i)=> i===idx ? { ...it, observacion: val } : it) }))

  const handleGuardar = () => {
    if (!conductor || !placa) return alert('Conductor y placa son obligatorios')
    if (!firmaDataURL) return alert('Debes registrar la firma del conductor')
    const record = { fecha, sede, conductor, cc, placa, placaRemolque, marca, linea, modelo, tipoVeh, carroceria, odometro, checks, observaciones, fotos, firma: firmaDataURL, apto, creadoEn: new Date().toISOString() }
    saveInspection(record)
    alert('Inspección registrada correctamente')
    goDetalle(0)
  }

  const generarPDF = async () => {
    const record = { fecha, sede, conductor, cc, placa, placaRemolque, marca, linea, modelo, tipoVeh, carroceria, odometro, checks, observaciones, fotos, firma: firmaDataURL, apto }
    await exportRecordToPDF(record)
  }

  return (
    <div style={{ maxWidth:960, margin:'0 auto' }}>
      <div style={{ padding:16, borderBottom:'1px solid #f3f4f6' }}>
        <div style={{ fontSize:20, fontWeight:800 }}>Nueva inspección inicial</div>
        <div style={{ color:'#6b7280' }}>Completa los campos y registra la firma.</div>
      </div>

      <div style={{ padding:16 }}>
        <Tag>Datos generales</Tag>
        <Field label="Fecha" value={fecha} onChange={setFecha} placeholder="AAAA-MM-DD" />
        <Field label="Sede" value={sede} onChange={setSede} />
        <Field label="Conductor" value={conductor} onChange={setConductor} />
        <Field label="C.C." value={cc} onChange={setCc} />
        <Field label="Placa (cabezote)" value={placa} onChange={setPlaca} />
        <Field label="Placa (remolque)" value={placaRemolque} onChange={setPlacaRemolque} />
        <Field label="Marca" value={marca} onChange={setMarca} />
        <Field label="Línea" value={linea} onChange={setLinea} />
        <Field label="Modelo" value={modelo} onChange={setModelo} />
        <Field label="Tipo de vehículo" value={tipoVeh} onChange={setTipoVeh} suggestions={TIPOS_VEHICULO} />
        <Field label="Tipo de carrocería" value={carroceria} onChange={setCarroceria} suggestions={TIPOS_CARROCERIA} />
        <Field label="Odómetro" value={odometro} onChange={setOdometro} />

        {SECCIONES.map(sec => (
          <div key={sec.id} style={{ marginTop:18 }}>
            <Tag>{sec.titulo}</Tag>
            {checks[sec.id].map((it, idx) => (
              <ItemRow key={idx} nombre={it.nombre} estado={it.estado} setEstado={v=>setEstadoItem(sec.id, idx, v)} observacion={it.observacion} setObservacion={v=>setObsItem(sec.id, idx, v)} />
            ))}
          </div>
        ))}

        <div style={{ height:12 }} />
        <Tag>Observaciones generales</Tag>
        <textarea placeholder="Observaciones generales" value={observaciones} onChange={e=>setObservaciones(e.target.value)} style={{ width:'100%', minHeight:90, border:'1px solid #e5e7eb', borderRadius:10, padding:10 }} />

        <div style={{ height:12 }} />
        <Tag>Fotografías</Tag>
        <input type="file" multiple accept="image/*" onChange={onFotosChange} />
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginTop:8 }}>
          {fotos.map((uri, idx) => (
            <div key={idx} style={{ width:80, height:80, borderRadius:10, overflow:'hidden', border:'1px solid #e5e7eb' }}>
              <img src={uri} alt={`foto-${idx}`} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
            </div>
          ))}
        </div>

        <div style={{ height:12 }} />
        <Tag>Firma del conductor</Tag>
        <div style={{ border:'1px solid #e5e7eb', borderRadius:10, padding:10 }}>
          <SignatureCanvas ref={sigRef} penColor="#000" canvasProps={{ width: 600, height: 180, className: 'sigCanvas' }} backgroundColor="#fff" />
          <div style={{ display:'flex', gap:8, marginTop:8 }}>
            <button onClick={limpiarFirma} style={{ padding:'8px 12px', border:'1px solid #e5e7eb', background:'#fff', borderRadius:8, cursor:'pointer' }}>Limpiar</button>
            <button onClick={guardarFirma} style={{ padding:'8px 12px', border:'1px solid #111827', background:'#111827', color:'#fff', borderRadius:8, cursor:'pointer' }}>Guardar firma</button>
          </div>
          {firmaDataURL ? (
            <div style={{ marginTop:8 }}>
              <img src={firmaDataURL} alt="firma" style={{ width:'100%', maxWidth:600, height:120, objectFit:'contain', border:'1px solid #e5e7eb' }} />
            </div>
          ) : null}
        </div>

        <div style={{ height:16 }} />
        <Tag>Concepto final</Tag>
        <PillToggle value={apto ? 'ok' : 'nok'} onChange={v=>setApto(v==='ok')} />

        <div style={{ height:20 }} />
        <div style={{ display:'flex', gap:10 }}>
          <button onClick={handleGuardar} style={{ flex:1, background:'#16a34a', color:'#fff', padding:14, borderRadius:12, border:'none', cursor:'pointer', fontWeight:700 }}>Guardar</button>
          <button onClick={generarPDF} style={{ flex:1, background:'#111827', color:'#fff', padding:14, borderRadius:12, border:'none', cursor:'pointer', fontWeight:700 }}>Generar PDF</button>
        </div>
      </div>
    </div>
  )
}

function Detalle({ index, goHome }) {
  const [record, setRecord] = useState(null)
  useEffect(() => { const arr = listInspections(); setRecord(arr[index]) }, [index])
  if (!record) return <div style={{ padding:16 }}>Cargando…</div>
  const exportarPDF = async () => { await exportRecordToPDF(record) }
  return (
    <div style={{ maxWidth:960, margin:'0 auto' }}>
      <div style={{ padding:16, borderBottom:'1px solid #f3f4f6' }}>
        <div style={{ fontSize:20, fontWeight:800 }}>Detalle de inspección</div>
        <div style={{ color:'#6b7280' }}>{record.placa} • {record.fecha} • {record.conductor}</div>
      </div>
      <div style={{ padding:16 }}>
        <KeyVal k="Sede" v={record.sede} />
        <KeyVal k="C.C." v={record.cc} />
        <KeyVal k="Placa (cabezote)" v={record.placa} />
        <KeyVal k="Placa (remolque)" v={record.placaRemolque} />
        <KeyVal k="Marca" v={record.marca} />
        <KeyVal k="Línea" v={record.linea} />
        <KeyVal k="Modelo" v={record.modelo} />
        <KeyVal k="Tipo de vehículo" v={record.tipoVeh} />
        <KeyVal k="Carrocería" v={record.carroceria} />
        <KeyVal k="Odómetro" v={record.odometro} />
        <KeyVal k="Concepto" v={record.apto ? 'APTO' : 'NO APTO'} />
        {Object.keys(record.checks).map(secId => (
          <div key={secId} style={{ marginTop:16 }}>
            <Tag>{SECCIONES.find(s=>s.id===secId)?.titulo || secId}</Tag>
            {record.checks[secId].map((it, idx) => (
              <div key={idx} style={{ padding:'8px 0', borderBottom:'1px solid #f3f4f6' }}>
                <div style={{ fontWeight:600 }}>{it.nombre}</div>
                <div>Estado: {it.estado.toUpperCase()}</div>
                {it.observacion ? <div>Obs: {it.observacion}</div> : null}
              </div>
            ))}
          </div>
        ))}
        <div style={{ marginTop:12 }}>
          <Tag>Observaciones generales</Tag>
          <div>{record.observaciones || '—'}</div>
        </div>
        <div style={{ marginTop:12 }}>
          <Tag>Firma del conductor</Tag>
          {record.firma ? <img src={record.firma} alt="firma" style={{ width:'100%', maxWidth:600, height:160, objectFit:'contain', border:'1px solid #e5e7eb' }} /> : '—'}
        </div>
        <div style={{ marginTop:12 }}>
          <Tag>Fotos</Tag>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            {(record.fotos||[]).map((uri, idx) => (
              <div key={idx} style={{ width:80, height:80, borderRadius:10, overflow:'hidden', border:'1px solid #e5e7eb' }}>
                <img src={uri} alt={`foto-${idx}`} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              </div>
            ))}
          </div>
        </div>
        <div style={{ height:20 }} />
        <button onClick={exportarPDF} style={{ background:'#111827', color:'#fff', padding:14, borderRadius:12, border:'none', cursor:'pointer', fontWeight:700 }}>Exportar PDF</button>
      </div>
    </div>
  )
}

async function exportRecordToPDF(rec) {
  const container = document.createElement('div')
  container.style.padding = '18px'
  container.style.width = '800px'
  container.style.fontFamily = 'Segoe UI, Roboto, Arial'

  const h = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d }

  container.appendChild(h('<h2 style="margin:0 0 10px">INSPECCIÓN INICIAL VEHÍCULO PESADO</h2>'))
  const grid = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px">
      <div><b>Fecha:</b> ${esc(rec.fecha||'')}</div>
      <div><b>Sede:</b> ${esc(rec.sede||'')}</div>
      <div><b>Conductor:</b> ${esc(rec.conductor||'')}</div>
      <div><b>C.C.:</b> ${esc(rec.cc||'')}</div>
      <div><b>Placa (cabezote):</b> ${esc(rec.placa||'')}</div>
      <div><b>Placa (remolque):</b> ${esc(rec.placaRemolque||'')}</div>
      <div><b>Marca:</b> ${esc(rec.marca||'')}</div>
      <div><b>Línea:</b> ${esc(rec.linea||'')}</div>
      <div><b>Modelo:</b> ${esc(rec.modelo||'')}</div>
      <div><b>Tipo vehículo:</b> ${esc(rec.tipoVeh||'')}</div>
      <div><b>Carrocería:</b> ${esc(rec.carroceria||'')}</div>
      <div><b>Odómetro:</b> ${esc(rec.odometro||'')}</div>
      <div><b>Concepto final:</b> ${rec.apto ? 'APTO' : 'NO APTO'}</div>
    </div>`
  container.appendChild(h(grid))

  Object.keys(rec.checks).forEach(secId => {
    const title = (SECCIONES.find(s=>s.id===secId)?.titulo) || secId
    const rows = rec.checks[secId].map(it => `
      <tr>
        <td style="border:1px solid #e5e7eb;padding:4px">${esc(it.nombre)}</td>
        <td style="border:1px solid #e5e7eb;padding:4px;text-align:center">${it.estado.toUpperCase()}</td>
        <td style="border:1px solid #e5e7eb;padding:4px">${esc(it.observacion||'')}</td>
      </tr>`).join('')
    container.appendChild(h(`<h3 style="margin:12px 0 6px">${esc(title)}</h3>`))
    container.appendChild(h(`<table style="border-collapse:collapse;font-size:11px;width:100%"><thead><tr><th style="border:1px solid #e5e7eb;padding:4px">Ítem</th><th style="border:1px solid #e5e7eb;padding:4px">Estado</th><th style="border:1px solid #e5e7eb;padding:4px">Obs.</th></tr></thead><tbody>${rows}</tbody></table>`))
  })

  container.appendChild(h(`<h3 style="margin:12px 0 6px">Observaciones generales</h3><div style="font-size:12px">${esc(rec.observaciones||'')}</div>`))

  container.appendChild(h('<h3 style="margin:12px 0 6px">Firma del conductor</h3>'))
  if (rec.firma) {
    const img = new Image(); img.src = rec.firma; img.style.width='300px'; img.style.height='120px'; img.style.objectFit='contain'; img.style.border='1px solid #e5e7eb';
    container.appendChild(img)
  } else {
    container.appendChild(h('<div>—</div>'))
  }

  container.appendChild(h('<h3 style="margin:12px 0 6px">Evidencias fotográficas</h3>'))
  const fotosWrap = h('<div></div>')
  ;(rec.fotos||[]).forEach(u => { const im = new Image(); im.src = u; im.style.width='140px'; im.style.height='140px'; im.style.objectFit='cover'; im.style.border='1px solid #e5e7eb'; im.style.margin='6px'; fotosWrap.appendChild(im) })
  container.appendChild(fotosWrap)

  document.body.appendChild(container)
  const canvas = await html2canvas(container, { scale: 2 })
  document.body.removeChild(container)

  const imgData = canvas.toDataURL('image/png')
  const pdf = new jsPDF('p', 'pt', 'a4')
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgWidth = pageWidth - 40
  const imgHeight = canvas.height * imgWidth / canvas.width

  let y = 20
  let remaining = imgHeight
  while (remaining > 0) {
    pdf.addImage(imgData, 'PNG', 20, y, imgWidth, imgHeight, undefined, 'FAST')
    remaining -= (pageHeight - 40)
    if (remaining > 0) pdf.addPage()
  }

  pdf.save(`inspeccion_${(rec.placa||'').replaceAll(' ','_')}_${rec.fecha||'fecha'}.pdf`)
}

function esc(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

export default function App() {
  const [route, setRoute] = useState({ name:'home' })
  const goHome = () => setRoute({ name:'home' })
  const goNueva = () => setRoute({ name:'nueva' })
  const goDetalle = (index) => setRoute({ name:'detalle', index })
  return (
    <div>
      {route.name==='home' && <Home goNueva={goNueva} goDetalle={goDetalle} />}
      {route.name==='nueva' && <Nueva goHome={goHome} goDetalle={goDetalle} />}
      {route.name==='detalle' && <Detalle index={route.index} goHome={goHome} />}
    </div>
  )
}
