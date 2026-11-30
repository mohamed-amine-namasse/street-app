import axios from 'axios';

const api = axios.create({ baseURL: 'https://geo.api.gouv.fr', timeout: 5000 });
const { data } = await api.get('/communes?codePostal=69001');