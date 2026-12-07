export { pack } from "./pack";
export * from "./components";
export * from "./archetypes";

export { model } from "./model";

export const example = [
  '{"id":"h1","c":"Header","title":"Wander","sub":"Japan for two · 4–13 March"}',
  '{"id":"l1","c":"List","style":"cards","rows":[{"title":"Ten days in Japan","meta":"4–13 March · Sam and Jo","photo":"local:1","goto":"trip"}]}',
  '{"id":"b1","c":"Button","label":"Add a trip","goto":"new_trip"}',
  '{"id":"h2","c":"Header","title":"Ten days in Japan"}',
  '{"id":"t1","c":"Timer","style":"until","label":"Departure","until":"2027-03-04"}',
  '{"id":"w1","c":"Weather","place":"Tokyo","from":"2027-03-04","to":"2027-03-07"}',
  '{"id":"i1","c":"Itinerary","days":[{"date":"2027-03-04","place":"Tokyo","stops":[{"time":"11:30","title":"Arrive at Haneda","kind":"travel","goto":"arrival"}]},{"date":"2027-03-05","place":"Tokyo","stops":[{"time":"09:00","title":"Shinjuku Gyoen","kind":"stop","goto":"garden"}]},{"date":"2027-03-06","place":"Tokyo","stops":[{"time":"12:00","title":"Lunch in Asakusa","kind":"meal","goto":"asakusa"}]},{"date":"2027-03-07","place":"Kyoto","stops":[{"time":"08:30","title":"Shinkansen to Kyoto","kind":"travel","minutes":130,"goto":"pass"},{"time":"15:00","title":"Kyoto Garden Inn","kind":"stay","goto":"hotel"}]},{"date":"2027-03-08","place":"Kyoto","stops":[{"time":"08:00","title":"Fushimi Inari","kind":"stop","goto":"kyoto_day"},{"time":"13:00","title":"Nishiki Market","kind":"meal","goto":"kyoto_day"}]},{"date":"2027-03-09","place":"Kyoto","stops":[{"time":"09:30","title":"Kiyomizu-dera","kind":"stop","goto":"kiyomizu"}]},{"date":"2027-03-10","place":"Osaka","stops":[{"time":"10:30","title":"Train to Osaka","kind":"travel","minutes":30,"goto":"osaka_train"}]},{"date":"2027-03-11","place":"Osaka","stops":[{"time":"10:00","title":"Osaka Castle","kind":"stop","goto":"castle"}]},{"date":"2027-03-12","place":"Osaka","stops":[{"time":"18:00","title":"Dotonbori dinner","kind":"meal","goto":"dinner"}]},{"date":"2027-03-13","place":"Osaka","stops":[{"time":"09:00","title":"Train to Kansai airport","kind":"travel","minutes":45,"goto":"airport"}]}]}',
  '{"id":"b2","c":"Button","label":"Get ready","goto":"packing"}',
  '{"id":"h3","c":"Header","style":"back","title":"Kyoto · 8 March"}',
  '{"id":"t2","c":"Timeline","style":"day","items":[{"time":"08:00","title":"Fushimi Inari"},{"time":"13:00","title":"Nishiki Market"}]}',
  '{"id":"m1","c":"MapPins","pins":[{"label":"Fushimi Inari"},{"label":"Nishiki Market"}]}',
  '{"id":"r1","c":"Reservation","kind":"stay","title":"Kyoto Garden Inn","to":"Kyoto","start":{"date":"2027-03-07","time":"15:00"},"end":{"date":"2027-03-10","time":"10:00"},"ref":"KY7M4","seat":"Room 204"}',
  '{"id":"r2","c":"Route","stops":[{"label":"Kyoto Garden Inn"},{"label":"Fushimi Inari"},{"label":"Nishiki Market"}]}',
  '{"id":"h4","c":"Header","style":"back","title":"Shinkansen pass"}',
  '{"id":"r3","c":"Reservation","kind":"train","title":"Shinkansen to Kyoto","from":"Tokyo","to":"Kyoto","start":{"date":"2027-03-07","time":"08:30"},"end":{"date":"2027-03-07","time":"10:40"},"ref":"JP8K2","seat":"8A","code":true,"style":"pass"}',
  '{"id":"k1","c":"KeyValue","pairs":[{"label":"Car","value":"8"},{"label":"Boarding","value":"Tokyo Station"}]}',
  '{"id":"h5","c":"Header","title":"Documents"}',
  '{"id":"s1","c":"Segmented","options":[{"label":"Bookings"},{"label":"Documents"}],"at":1}',
  '{"id":"d1","c":"TravelDocs","tripEnds":"2027-03-13","docs":[{"kind":"passport","who":"Sam","number":"","expires":"2028-08-22"},{"kind":"passport","who":"Jo","number":"","expires":"2029-06-11"}]}',
  '{"id":"h6","c":"Header","title":"Packing for Japan"}',
  '{"id":"t3","c":"Timer","style":"until","label":"Departure","until":"2027-03-04"}',
  '{"id":"p1","c":"PackingList","groups":[{"label":"Clothes","items":[{"name":"T-shirts","qty":3,"packed":true},{"name":"Jeans","qty":2,"packed":true},{"name":"Socks","qty":5,"packed":true},{"name":"Walking shoes","packed":true},{"name":"Rain jacket","packed":false}]},{"label":"Tech","items":[{"name":"Chargers","qty":2,"packed":true},{"name":"Phone","packed":true},{"name":"Travel adapter","packed":true},{"name":"Power bank","packed":false},{"name":"Headphones","packed":false}]}]}',
  '{"id":"h7","c":"Header","title":"Travel tools"}',
  '{"id":"c1","c":"Converter","value":12000}',
  '{"id":"c2","c":"Clocks","places":[{"label":"London","zone":"Europe/London"},{"label":"Tokyo","zone":"Asia/Tokyo"}]}',
  '{"id":"h8","c":"Header","title":"Flight to Tokyo"}',
  '{"id":"f1","c":"FlightStatus","flight":"NH 212","airline":"All Nippon Airways","origin":"LHR","originCity":"London","destination":"HND","destinationCity":"Tokyo","scheduledDep":"19:00","estimatedDep":"19:45","scheduledArr":"17:20","estimatedArr":"18:05","status":"in_air","progress":0.62,"terminal":"2","gate":"B42"}',
  '{"id":"h9","c":"Header","title":"Bags at Haneda"}',
  '{"id":"b3","c":"BagTracker","bags":[{"tag":"NH 674205","label":"Blue suitcase","flight":"NH 212","carousel":"5","steps":[{"stage":"checked_in","at":"16:50","location":"London Heathrow","done":true},{"stage":"loaded","at":"18:42","done":true},{"stage":"unloaded","at":"18:14","location":"Tokyo Haneda","done":true},{"stage":"carousel","at":"18:31","done":true}]}]}',
  '{"id":"h10","c":"Header","title":"Seats to Tokyo"}',
  '{"id":"cs1","c":"CabinSeats","cabin":"NH 212 Economy","passenger":"Sam","columns":["A","B","","C","D"],"rows":[{"row":11,"seats":[{"col":"A","status":"occupied"},{"col":"B","status":"open"},{"col":"C","status":"open"},{"col":"D","status":"occupied"}]},{"row":12,"exit":true,"seats":[{"col":"A","status":"extra","fee":45},{"col":"B","status":"open"},{"col":"C","status":"selected","fee":35},{"col":"D","status":"extra","fee":45}]}]}',
  "",
].join("\n");
