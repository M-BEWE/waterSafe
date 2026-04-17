/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, PlusCircle, Layers, LocateFixed } from 'lucide-react';
import { motion } from 'motion/react';
import { collection, query, limit, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { WaterReport } from '../types';

// Use standard URLs for marker icons to avoid build issues with local assets in TS
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

L.Marker.prototype.options.icon = defaultIcon;

function LocationMarker() {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const map = useMap();

  useEffect(() => {
    map.locate().on("locationfound", function (e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
      map.flyTo(e.latlng, map.getZoom());
    });
  }, [map]);

  return position === null ? null : (
    <Marker position={position}>
      <Popup>You are here</Popup>
    </Marker>
  );
}

export default function MapScreen() {
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'review' | 'resolved'>('all');
  const [reports, setReports] = useState<WaterReport[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WaterReport));
      setReports(docs);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="relative h-[calc(100vh-200px)] w-full overflow-hidden rounded-[2.5rem] mt-4 shadow-xl bg-surface-container-low border border-outline-variant">
      <MapContainer 
        center={[-15.42, 28.24]} 
        zoom={13} 
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {reports.filter(r => activeFilter === 'all' || r.status === activeFilter).map(report => (
          <Marker key={report.id} position={[report.location.lat, report.location.lng]}>
            <Popup>
              <div className="p-2 min-w-[120px]">
                <h4 className="font-extrabold text-sm capitalize">{report.issueType} Report</h4>
                <div className={`mt-1 text-[10px] font-black uppercase tracking-widest ${
                  report.status === 'resolved' ? 'text-secondary' : 
                  report.status === 'review' ? 'text-yellow-600' : 'text-error'
                }`}>
                  Status: {report.status}
                </div>
                <p className="text-[10px] text-outline mt-2 italic">Reported by: {report.userName}</p>
                {report.description && <p className="text-[10px] mt-2 text-on-surface-variant line-clamp-2">{report.description}</p>}
              </div>
            </Popup>
          </Marker>
        ))}

        <LocationMarker />
      </MapContainer>

      {/* Map Controls */}
      <div className="absolute top-6 left-6 z-20 space-y-2">
        <div className="bg-secondary-container/90 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 shadow-sm border border-secondary/10">
          <LocateFixed className="text-on-secondary-container w-3 h-3" />
          <span className="text-[10px] font-bold text-on-secondary-container tracking-tight uppercase">Live District Map</span>
        </div>
      </div>

      <div className="absolute top-6 right-6 z-20 flex flex-col gap-2">
        <button className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg text-on-surface hover:bg-white active:scale-95 transition-all">
          <Layers className="w-5 h-5" />
        </button>
        <button className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg text-on-surface hover:bg-white active:scale-95 transition-all">
          <Navigation className="w-5 h-5" />
        </button>
      </div>

      {/* Filter Chips */}
      <div className="absolute bottom-32 left-6 z-20 flex gap-2 overflow-x-auto pb-4 no-scrollbar pr-6 max-w-[calc(100%-48px)]">
        {['all', 'pending', 'review', 'resolved'].map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f as any)}
            className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] whitespace-nowrap transition-all shadow-xl active:scale-95 ${
              activeFilter === f 
                ? 'bg-primary text-white ring-4 ring-primary/20 scale-105' 
                : 'bg-white/95 dark:bg-surface-container-highest backdrop-blur-md text-on-surface hover:bg-white border border-outline-variant/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                f === 'pending' ? 'bg-error animate-pulse' : 
                f === 'review' ? 'bg-yellow-500' : 
                f === 'resolved' ? 'bg-secondary' : 
                'bg-primary'
              }`} />
              {f}
            </div>
          </button>
        ))}
      </div>

      {/* Action Button */}
      <div className="absolute bottom-8 right-8 z-20">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="w-14 h-14 bg-primary text-white rounded-2xl shadow-2xl flex items-center justify-center"
        >
          <PlusCircle className="w-6 h-6" />
        </motion.button>
      </div>
    </div>
  );
}
