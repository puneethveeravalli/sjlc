import {useEffect,useState} from 'react';import axios from 'axios';
export function useSite(){const [site,setSite]=useState(null);useEffect(()=>{let live=true;axios.get('/api/cms/public/site').then(r=>live&&setSite(r.data)).catch(()=>{});return()=>{live=false}},[]);return site}
