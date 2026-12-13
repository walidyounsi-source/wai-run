from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={"width":393,"height":852})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('http://localhost:4173')
 click=lambda t:p.get_by_text(t,exact=True).last.click()
 field=lambda n:p.locator('[name='+n+']')
 click('Mode démo')
 field('name').fill('Test')
 field('password').fill('test-password-123')
 click('Créer mon profil')
 click('Coaching et exercices')
 p.locator('dialog .figure').wait_for()
 p.locator('dialog').get_by_label('Bibliothèque').select_option(label='Squat')
 p.locator('dialog').get_by_text('Squat · Cuisses et fessiers').wait_for()
 p.get_by_label('Fermer').click()
 click('Faire le bilan')
 field('feel').select_option(label='En forme')
 click('Enregistrer')
 click('Entraînement')
 field('cleared').check()
 for box in field('days').all(): box.check()
 click('Actualiser le plan')
 p.wait_for_timeout(300)
 p.wait_for_selector('.figure')
 click('Pause animation')
 click('Animer')
 p.get_by_label('Bibliothèque').select_option('5')
 assert 'Squat' in p.locator('.guide b').inner_text()
 click('Rappels calendrier')
 with p.expect_download() as dl: click('Exporter ICS')
 assert 'BEGIN:VEVENT' in dl.value.path().read_text()
 click('Aujourd’hui')
 p.screenshot(path='/tmp/private.png')
 click('Voir la séance')
 with p.expect_download() as dl:click('Exporter FIT')
 assert dl.value.path().read_bytes()[8:12]==b'.FIT'
 click('Démarrer')
 p.wait_for_timeout(1250)
 click('Pause')
 click('Reprendre')
 p.get_by_label('Fermer').click()
 click('Progression')
 click('Importer FIT, GPX ou TCX')
 xml=b'<gpx><trk><type>running</type><trkseg><trkpt lat="0" lon="0"><time>2023-01-01T10:00:00Z</time></trkpt><trkpt lat="0" lon="0.01"><time>2023-01-01T10:06:00Z</time></trkpt></trkseg></trk></gpx>'
 tcx=b'<TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2022-01-01T10:00:00Z</Id><Lap><TotalTimeSeconds>1200</TotalTimeSeconds><DistanceMeters>4000</DistanceMeters><Track><Trackpoint><Time>2022-01-01T10:00:00Z</Time><HeartRateBpm><Value>130</Value></HeartRateBpm></Trackpoint><Trackpoint><Time>2022-01-01T10:00:05Z</Time><HeartRateBpm><Value>150</Value></HeartRateBpm></Trackpoint></Track></Lap></Activity></Activities></TrainingCenterDatabase>'
 p.once('dialog',lambda dialog:dialog.accept())
 p.locator('input[type=file]').set_input_files([dict(name=n,mimeType='text/xml',buffer=v) for n,v in [('a.gpx',xml),('b.gpx',xml),('c.tcx',tcx)]])
 p.get_by_text('2 ajout(s), 1 doublon(s)').wait_for()
 click('Aujourd’hui')
 p.locator('.vitals').get_by_text('140 bpm', exact=True).wait_for()
 click('Parcours')
 p.locator('input[type=file]').set_input_files(dict(name='a.gpx',mimeType='text/xml',buffer=xml))
 with p.expect_download() as dl:click('Exporter GPX')
 assert dl.value.path().read_text().count('<trkpt')==2
 click('Profil')
 p.route('**/api/garmin-status', lambda route: route.fulfill(json={'result':'accepted'}))
 click('Garmin Connect')
 click('Vérifier la clé Garmin')
 p.get_by_text('Garmin a accepté la clé.', exact=True).wait_for()
 p.unroute('**/api/garmin-status')
 p.route('**/api/garmin-status', lambda route: route.fulfill(status=502, json={'result':'upstream_error','garminStatus':503}))
 click('Vérifier la clé Garmin')
 p.get_by_text('L’API Garmin a répondu avec un statut inattendu. (HTTP 503)', exact=True).wait_for()
 p.route('**/api/garmin-activities', lambda route: route.fulfill(json={'result':'activities','activities':[
     {'garminId':'123456','day':'2024-01-02','start':1704189600000,'km':6,'min':35,'sport':'running','hr':146,'maxHr':162,'source':'Garmin Connect'}
 ]}))
 click('Synchroniser les activités')
 p.get_by_text('1 ajoutée(s), 0 mise(s) à jour, 0 déjà enregistrée(s).', exact=True).wait_for()
 click('Synchroniser les activités')
 p.get_by_text('0 ajoutée(s), 0 mise(s) à jour, 1 déjà enregistrée(s).', exact=True).wait_for()
 p.get_by_label('Fermer').click()
 click('Aujourd’hui')
 p.locator('.vitals').get_by_text('146 bpm', exact=True).wait_for()
 click('Profil')
 with p.expect_download() as dl:click('Sauvegarde chiffrée')
 path=Path(tmp)/'copy.json'
 dl.value.save_as(path)
 assert 'Test' not in path.read_text()
 click('Supprimer mon profil')
 click('Supprimer')
 click('Profil')
 click('Restaurer un coffre chiffré')
 field('backup').set_input_files(path)
 field('secret').fill('test-password-123')
 p.on('dialog',lambda dialog:dialog.accept())
 with p.expect_navigation():click('Restaurer')
 click('Mode démo')
 field('password').fill('test-password-123')
 click('Déverrouiller')
 click('Progression')
 p.get_by_text('140 bpm', exact=False).last.wait_for()
 p.evaluate("""() => {
    let cb;
    let longitude = 0;
    let timestamp = Date.now();
    window.emitFix = (nextLongitude) => {
      longitude = nextLongitude;
      cb?.({coords: {latitude:0, longitude, accuracy:3}, timestamp: timestamp += 2000});
    };
    navigator.geolocation.watchPosition = (callback) => {
      cb = callback;
      window.emitFix(longitude);
      return 1;
    };
    navigator.geolocation.clearWatch = () => { cb = undefined; };
 }""")
 click('Aujourd’hui')
 click('Démarrer un run')
 click('Démarrer')
 p.get_by_text('Signal GPS reçu', exact=True).wait_for()
 p.wait_for_timeout(1200)
 p.evaluate('window.emitFix(0.00011)')
 p.locator('dialog').get_by_text('0.01 km', exact=True).wait_for()
 click('Mettre en pause')
 p.evaluate('window.emitFix(0.01)')
 click('Reprendre le run')
 p.get_by_text('Signal GPS reçu', exact=True).wait_for()
 click('Terminer le run')
 p.locator('dialog').get_by_text('0.01 km', exact=True).wait_for()
 click('Enregistrer le run')
 p.wait_for_selector('dialog', state='hidden')
 click('Parcours')
 p.get_by_role('button', name='Voir le run du', exact=False).click()
 p.get_by_text('Trace du run', exact=False).wait_for()
 assert not errors,errors
 print('mobile OK')
