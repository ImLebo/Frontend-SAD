import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { X, Check, MapPin, LocateFixed } from 'lucide-react';
import L from 'leaflet';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Props {
  isOpen?: boolean;
  initialLat?: number;
  initialLng?: number;
  onSave?: (lat: number, lng: number) => void;
  onSelectLocation?: (lat: number, lng: number) => void;
  onClose: () => void;
}

function LocationMarker({
  position,
  onMapClick,
}: {
  position: [number, number];
  onMapClick: (pos: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? <Marker position={position} /> : null;
}

function MapViewUpdater({ position, syncVersion }: { position: [number, number]; syncVersion: number }) {
  const map = useMap();
  useEffect(() => {
    if (syncVersion > 0) {
      map.setView(position, map.getZoom(), { animate: true });
    }
  }, [syncVersion, position, map]);
  return null;
}

export default function LocationPickerModal({
  isOpen = true,
  initialLat = 5.239971,
  initialLng = -75.782206,
  onSave,
  onSelectLocation,
  onClose,
}: Props) {
  const [position, setPosition] = useState<[number, number]>([initialLat, initialLng]);
  const [latInput, setLatInput] = useState<string>(initialLat.toFixed(6));
  const [lngInput, setLngInput] = useState<string>(initialLng.toFixed(6));
  const [coordError, setCoordError] = useState<string | null>(null);
  const [mapSyncVersion, setMapSyncVersion] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      const validLat = Number.isFinite(initialLat) ? initialLat : 5.239971;
      const validLng = Number.isFinite(initialLng) ? initialLng : -75.782206;
      setPosition([validLat, validLng]);
      setLatInput(validLat.toFixed(6));
      setLngInput(validLng.toFixed(6));
      setCoordError(null);
      setMapSyncVersion((v) => v + 1);
    }
  }, [isOpen, initialLat, initialLng]);

  if (isOpen === false) return null;

  const parseCoordinate = (raw: string): number | null => {
    const cleaned = raw.trim().replace(',', '.');
    if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  };

  const applyTypedCoordinates = (nextLatRaw: string, nextLngRaw: string) => {
    const parsedLat = parseCoordinate(nextLatRaw);
    const parsedLng = parseCoordinate(nextLngRaw);

    if (parsedLat === null || parsedLng === null) {
      setCoordError('Ingresa coordenadas decimales válidas (ej. 5.239971 y -75.782206).');
      return;
    }
    if (parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
      setCoordError('Latitud debe estar entre -90 y 90; Longitud entre -180 y 180.');
      return;
    }

    setCoordError(null);
    setPosition([parsedLat, parsedLng]);
    setMapSyncVersion((v) => v + 1);
  };

  const handleLatChange = (val: string) => {
    // Permitir pegar directamente "lat, lng" en el campo de latitud
    if (val.includes(',')) {
      const parts = val.split(',').map((p) => p.trim());
      if (parts.length === 2 && !Number.isNaN(Number(parts[0])) && !Number.isNaN(Number(parts[1]))) {
        setLatInput(parts[0]);
        setLngInput(parts[1]);
        applyTypedCoordinates(parts[0], parts[1]);
        return;
      }
    }
    setLatInput(val);
    applyTypedCoordinates(val, lngInput);
  };

  const handleLngChange = (val: string) => {
    setLngInput(val);
    applyTypedCoordinates(latInput, val);
  };

  const handleMapClick = (pos: [number, number]) => {
    setPosition(pos);
    setLatInput(pos[0].toFixed(6));
    setLngInput(pos[1].toFixed(6));
    setCoordError(null);
  };

  const handleConfirm = () => {
    if (coordError) return;
    if (onSave) onSave(position[0], position[1]);
    if (onSelectLocation) onSelectLocation(position[0], position[1]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[84vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-800 text-white">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white shadow-sm">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">Fijar Ubicación Exacta en el Mapa (GPS)</h3>
              <p className="text-xs text-slate-300">Haz clic en el mapa o escribe las coordenadas directamente para ubicar el predio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-xl hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Barra editable de coordenadas manuales */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 shrink-0">
            <LocateFixed className="h-4 w-4 text-rose-600" />
            <span>Coordenadas GPS:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-slate-600 uppercase shrink-0 w-16">Latitud</label>
              <input
                type="text"
                inputMode="decimal"
                value={latInput}
                onChange={(e) => handleLatChange(e.target.value)}
                placeholder="Ej: 5.239971"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-rose-500 outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-slate-600 uppercase shrink-0 w-16">Longitud</label>
              <input
                type="text"
                inputMode="decimal"
                value={lngInput}
                onChange={(e) => handleLngChange(e.target.value)}
                placeholder="Ej: -75.782206"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-rose-500 outline-none"
              />
            </div>
          </div>
          {coordError && (
            <span className="text-[11px] font-semibold text-rose-600">{coordError}</span>
          )}
        </div>

        {/* Map */}
        <div className="flex-1 relative">
          <MapContainer
            center={position}
            zoom={15}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapViewUpdater position={position} syncVersion={mapSyncVersion} />
            <LocationMarker position={position} onMapClick={handleMapClick} />
          </MapContainer>

          {/* Floating coordinates badge */}
          <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur border border-slate-300 px-4 py-2.5 rounded-2xl text-xs text-slate-800 font-mono shadow-xl flex items-center space-x-2">
            <LocateFixed className="h-4 w-4 text-rose-600" />
            <span><strong>Lat:</strong> {position[0].toFixed(6)} | <strong>Lng:</strong> {position[1].toFixed(6)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center px-6">
          <span className="text-xs text-slate-500 font-medium">
            Mueve el pin haciendo clic en el mapa o editando Latitud y Longitud arriba.
          </span>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={!!coordError}
              className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-md transition cursor-pointer active:scale-95"
            >
              <Check className="h-4 w-4" />
              <span>Confirmar Coordenadas</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
export { LocationPickerModal };
