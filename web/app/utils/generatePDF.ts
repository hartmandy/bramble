import type { Animal, CenterAnimal, AnimalLog, CenterAnimalLog } from "~/types/database";

interface PDFExportOptions {
  animal: Animal | CenterAnimal;
  logs: (AnimalLog | CenterAnimalLog)[];
  isCenterAnimal?: boolean;
}

export function generateAnimalPDF(options: PDFExportOptions): void {
  const { animal, logs, isCenterAnimal } = options;

  // Sort logs by date, most recent first
  const sortedLogs = [...logs].sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date : new Date(a.date);
    const dateB = b.date instanceof Date ? b.date : new Date(b.date);
    return dateB.getTime() - dateA.getTime();
  });

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 20px;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
          }

          .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 3px solid #486B3D;
          }

          .header h1 {
            color: #486B3D;
            margin: 10px 0;
            font-size: 28px;
          }

          .header p {
            color: #666;
            margin: 5px 0;
            font-size: 14px;
          }

          .animal-info {
            background: #F5F5F5;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
          }

          .animal-photo {
            width: 100%;
            max-width: 400px;
            height: auto;
            border-radius: 8px;
            margin: 0 auto 20px;
            display: block;
          }

          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-top: 15px;
          }

          .info-item {
            margin-bottom: 10px;
          }

          .info-label {
            font-weight: 600;
            color: #486B3D;
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .info-value {
            color: #333;
            margin-top: 4px;
            font-size: 15px;
          }

          .status-badge {
            display: inline-block;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 600;
            text-transform: uppercase;
          }

          .status-in_care {
            background: #E8F5E9;
            color: #2E7D32;
          }

          .status-transferred {
            background: #E3F2FD;
            color: #1565C0;
          }

          .status-deceased {
            background: #FFEBEE;
            color: #C62828;
          }

          .status-released {
            background: #FFF3E0;
            color: #E65100;
          }

          .logs-section {
            margin-top: 40px;
          }

          .logs-section h2 {
            color: #486B3D;
            font-size: 22px;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #486B3D;
          }

          .log-entry {
            background: white;
            border: 1px solid #E0E0E0;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            page-break-inside: avoid;
          }

          .log-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #E0E0E0;
          }

          .log-date {
            font-weight: 600;
            color: #486B3D;
            font-size: 16px;
          }

          .log-time {
            color: #666;
            font-size: 14px;
          }

          .log-details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 15px;
          }

          .log-detail {
            padding: 8px;
            background: #F9F9F9;
            border-radius: 4px;
          }

          .log-detail-label {
            font-weight: 600;
            color: #666;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }

          .log-detail-value {
            color: #333;
            font-size: 14px;
          }

          .log-notes {
            background: #FFFAED;
            padding: 12px;
            border-left: 3px solid #93616D;
            border-radius: 4px;
            margin-top: 12px;
          }

          .log-notes-label {
            font-weight: 600;
            color: #93616D;
            font-size: 12px;
            text-transform: uppercase;
            margin-bottom: 6px;
          }

          .log-notes-text {
            color: #333;
            line-height: 1.5;
            font-size: 14px;
          }

          .log-care-plan {
            background: #F0F4FF;
            padding: 12px;
            border-left: 3px solid #54476B;
            border-radius: 4px;
            margin-top: 12px;
          }

          .log-care-plan-label {
            font-weight: 600;
            color: #54476B;
            font-size: 12px;
            text-transform: uppercase;
            margin-bottom: 6px;
          }

          .log-care-plan-text {
            color: #333;
            line-height: 1.5;
            font-size: 14px;
          }

          .log-photos {
            margin-top: 15px;
          }

          .log-photos-label {
            font-weight: 600;
            color: #486B3D;
            font-size: 13px;
            text-transform: uppercase;
            margin-bottom: 10px;
          }

          .photo-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 10px;
            margin-top: 10px;
          }

          .log-photo {
            width: 100%;
            height: auto;
            border-radius: 6px;
            border: 1px solid #E0E0E0;
          }

          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #E0E0E0;
            text-align: center;
            color: #666;
            font-size: 12px;
          }

          @media print {
            body {
              padding: 10px;
            }

            .log-entry {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Animal Care Record</h1>
          <p>Generated on ${new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}</p>
        </div>

        <div class="animal-info">
          ${animal.photoUrl ? `<img src="${animal.photoUrl}" class="animal-photo" alt="${animal.name}" />` : ''}

          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Name</div>
              <div class="info-value">${animal.name}</div>
            </div>

            ${animal.animalId ? `
              <div class="info-item">
                <div class="info-label">ID Number</div>
                <div class="info-value">${animal.animalId}</div>
              </div>
            ` : ''}

            <div class="info-item">
              <div class="info-label">Species</div>
              <div class="info-value">${animal.species}${animal.speciesDetail ? ` - ${animal.speciesDetail}` : ''}</div>
            </div>

            ${animal.category ? `
              <div class="info-item">
                <div class="info-label">Category</div>
                <div class="info-value">${animal.category}</div>
              </div>
            ` : ''}

            <div class="info-item">
              <div class="info-label">Status</div>
              <div class="info-value">
                <span class="status-badge status-${animal.status}">${animal.status.replace('_', ' ')}</span>
              </div>
            </div>

            ${animal.location ? `
              <div class="info-item">
                <div class="info-label">Location</div>
                <div class="info-value">${animal.location}</div>
              </div>
            ` : ''}

            ${'medicalNotes' in animal && animal.medicalNotes ? `
              <div class="info-item" style="grid-column: 1 / -1;">
                <div class="info-label">Medical Notes</div>
                <div class="info-value">${animal.medicalNotes}</div>
              </div>
            ` : ''}

            ${animal.medicationNeeded ? `
              <div class="info-item" style="grid-column: 1 / -1;">
                <div class="info-label">Medication Needed</div>
                <div class="info-value">${animal.medicationNeeded}</div>
              </div>
            ` : ''}

            ${animal.carePlan ? `
              <div class="info-item" style="grid-column: 1 / -1;">
                <div class="info-label">Care Plan</div>
                <div class="info-value">${animal.carePlan}</div>
              </div>
            ` : ''}

            ${isCenterAnimal && 'primaryCaretaker' in animal && animal.primaryCaretaker ? `
              <div class="info-item">
                <div class="info-label">Primary Caretaker</div>
                <div class="info-value">${animal.primaryCaretaker}</div>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="logs-section">
          <h2>Care Log History (${sortedLogs.length} ${sortedLogs.length === 1 ? 'entry' : 'entries'})</h2>

          ${sortedLogs.length === 0 ? `
            <p style="color: #666; font-style: italic;">No care logs recorded yet.</p>
          ` : sortedLogs.map(log => {
            const logDate = log.date instanceof Date ? log.date : new Date(log.date);
            const logTime = log.time instanceof Date ? log.time : new Date(log.time);

            const formattedDate = logDate.toLocaleDateString('en-US', {
              weekday: 'short',
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            });
            const formattedTime = logTime.toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            });

            const logAsAny = log as any;

            return `
              <div class="log-entry">
                <div class="log-header">
                  <span class="log-date">${formattedDate}</span>
                  <span class="log-time">${formattedTime}</span>
                </div>

                <div class="log-details">
                  ${logAsAny.uniqueId ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Unique ID</div>
                      <div class="log-detail-value">${logAsAny.uniqueId}</div>
                    </div>
                  ` : ''}

                  ${log.weight ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Weight</div>
                      <div class="log-detail-value">${log.weight}g</div>
                    </div>
                  ` : ''}

                  ${log.feedingAmount ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Feeding Amount</div>
                      <div class="log-detail-value">${log.feedingAmount}</div>
                    </div>
                  ` : ''}

                  ${log.bathroomHabits ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Bathroom Habits</div>
                      <div class="log-detail-value">${log.bathroomHabits}</div>
                    </div>
                  ` : ''}

                  ${logAsAny.medication ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Medication</div>
                      <div class="log-detail-value">${logAsAny.medication}</div>
                    </div>
                  ` : ''}

                  ${logAsAny.medicationStrength ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Dosage</div>
                      <div class="log-detail-value">${logAsAny.medicationStrength}</div>
                    </div>
                  ` : ''}

                  ${isCenterAnimal && 'userName' in log && log.userName ? `
                    <div class="log-detail">
                      <div class="log-detail-label">Logged By</div>
                      <div class="log-detail-value">${log.userName}</div>
                    </div>
                  ` : ''}
                </div>

                ${logAsAny.carePlan ? `
                  <div class="log-care-plan">
                    <div class="log-care-plan-label">Care Plan</div>
                    <div class="log-care-plan-text">${logAsAny.carePlan}</div>
                  </div>
                ` : ''}

                ${log.notes ? `
                  <div class="log-notes">
                    <div class="log-notes-label">Notes</div>
                    <div class="log-notes-text">${log.notes}</div>
                  </div>
                ` : ''}

                ${logAsAny.observationPhotos && logAsAny.observationPhotos.length > 0 ? `
                  <div class="log-photos">
                    <div class="log-photos-label">Observation Photos (${logAsAny.observationPhotos.length})</div>
                    <div class="photo-grid">
                      ${logAsAny.observationPhotos.map((photoUrl: string) => `
                        <img src="${photoUrl}" class="log-photo" alt="Observation photo" />
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div class="footer">
          <p>This document was generated by Bramble Wildlife Care App</p>
          <p>For wildlife rehabilitation use only</p>
        </div>
      </body>
    </html>
  `;

  // Create a new window with the HTML content and trigger print
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate PDF');
    return;
  }

  printWindow.document.write(html);
  printWindow.document.close();

  // Wait for images to load before printing
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
}
