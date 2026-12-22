(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.ExpertEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RISK_RANK = {
    KRITIS: 0,
    TINGGI: 1,
    SEDANG: 2,
    RENDAH: 3
  };

  function combineCF(cf1, cf2) {
    return cf1 + cf2 * (1 - cf1);
  }

  function roundNumber(value, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  function buildMaps(kb) {
    const faktaMap = new Map();
    const antaraMap = new Map();
    const akhirMap = new Map();

    (kb.fakta || []).forEach(function (item) {
      faktaMap.set(item.id_fakta, item);
    });
    (kb.kesimpulan_antara || []).forEach(function (item) {
      antaraMap.set(item.id, item);
    });
    (kb.kesimpulan_akhir || []).forEach(function (item) {
      akhirMap.set(item.id, item);
    });

    return { faktaMap: faktaMap, antaraMap: antaraMap, akhirMap: akhirMap };
  }

  function getSymbolLabel(id, maps) {
    if (maps.faktaMap.has(id)) {
      return maps.faktaMap.get(id).nama;
    }
    if (maps.antaraMap.has(id)) {
      return maps.antaraMap.get(id).nama;
    }
    if (maps.akhirMap.has(id)) {
      return maps.akhirMap.get(id).nama;
    }
    return id;
  }

  function compareAgendaRules(a, b) {
    if (b.premis_if.length !== a.premis_if.length) {
      return b.premis_if.length - a.premis_if.length;
    }
    const cfDiff = Number(b.cf_pakar) - Number(a.cf_pakar);
    if (cfDiff !== 0) {
      return cfDiff;
    }
    return String(a.id_rule).localeCompare(String(b.id_rule));
  }

  function runForwardChaining(kb, userFacts) {
    const maps = buildMaps(kb);
    const workingMemory = {};

    Object.keys(userFacts || {}).forEach(function (fid) {
      const value = Number(userFacts[fid]);
      if (value > 0) {
        workingMemory[fid] = value;
      }
    });

    const howTrace = [];
    const firedRules = new Set();
    const layers = ["antara", "akhir"];
    let stepIndex = 0;

    layers.forEach(function (layer) {
      let changed = true;

      while (changed) {
        changed = false;
        const agenda = (kb.aturan || []).filter(function (rule) {
          if (firedRules.has(rule.id_rule) || rule.tipe_hasil !== layer) {
            return false;
          }
          return (rule.premis_if || []).every(function (premiseId) {
            return (workingMemory[premiseId] || 0) > 0;
          });
        });

        if (agenda.length === 0) {
          break;
        }

        agenda.sort(compareAgendaRules);
        const chosen = agenda[0];
        const premiseDetails = chosen.premis_if.map(function (premiseId) {
          return {
            id: premiseId,
            nama: getSymbolLabel(premiseId, maps),
            cf: workingMemory[premiseId]
          };
        });

        const cfPremis = Math.min.apply(
          null,
          premiseDetails.map(function (item) {
            return item.cf;
          })
        );
        const cfPakar = Number(chosen.cf_pakar);
        const cfRule = cfPremis * cfPakar;
        const targetId = chosen.hasil_then;
        const prevCf = workingMemory[targetId] || 0;
        const newCf = prevCf > 0 ? combineCF(prevCf, cfRule) : cfRule;

        workingMemory[targetId] = newCf;
        firedRules.add(chosen.id_rule);
        changed = true;
        stepIndex += 1;

        howTrace.push({
          step: stepIndex,
          id_rule: chosen.id_rule,
          layer: layer,
          premis_if: chosen.premis_if.slice(),
          premis_detail: premiseDetails,
          cf_premis: cfPremis,
          cf_pakar: cfPakar,
          cf_rule: cfRule,
          hasil_then: targetId,
          hasil_nama: getSymbolLabel(targetId, maps),
          cf_prev_target: prevCf,
          cf_total_target: newCf,
          agenda_count: agenda.length,
          penjelasan: chosen.penjelasan,
          sumber: chosen.sumber
        });
      }
    });

    const kesimpulanAntara = (kb.kesimpulan_antara || [])
      .filter(function (item) {
        return (workingMemory[item.id] || 0) > 0;
      })
      .map(function (item) {
        const cf = workingMemory[item.id];
        return {
          id: item.id,
          nama: item.nama,
          deskripsi: item.deskripsi,
          cf: cf,
          cf_rounded: roundNumber(cf, 4),
          persen: roundNumber(cf * 100, 2)
        };
      })
      .sort(function (a, b) {
        return a.id.localeCompare(b.id);
      });

    const kesimpulanAkhir = (kb.kesimpulan_akhir || [])
      .filter(function (item) {
        return (workingMemory[item.id] || 0) > 0;
      })
      .map(function (item) {
        const cf = workingMemory[item.id];
        return {
          id: item.id,
          nama: item.nama,
          tingkat_risiko: item.tingkat_risiko,
          referensi_owasp: item.referensi_owasp,
          deskripsi: item.deskripsi,
          saran_dev: item.saran_dev || [],
          saran_non_dev: item.saran_non_dev || [],
          cf: cf,
          cf_rounded: roundNumber(cf, 4),
          persen: roundNumber(cf * 100, 2),
          related_trace: getTraceForConclusion(item.id, howTrace)
        };
      })
      .sort(function (a, b) {
        if (b.cf !== a.cf) {
          return b.cf - a.cf;
        }
        const rankA = RISK_RANK[a.tingkat_risiko] !== undefined ? RISK_RANK[a.tingkat_risiko] : 99;
        const rankB = RISK_RANK[b.tingkat_risiko] !== undefined ? RISK_RANK[b.tingkat_risiko] : 99;
        if (rankA !== rankB) {
          return rankA - rankB;
        }
        return a.id.localeCompare(b.id);
      });

    const activeFacts = (kb.fakta || [])
      .filter(function (item) {
        return (workingMemory[item.id_fakta] || 0) > 0;
      })
      .map(function (item) {
        return {
          id_fakta: item.id_fakta,
          nama: item.nama,
          kategori: item.kategori,
          cf: workingMemory[item.id_fakta]
        };
      });

    return {
      working_memory: workingMemory,
      active_facts: activeFacts,
      kesimpulan_antara: kesimpulanAntara,
      kesimpulan_akhir: kesimpulanAkhir,
      how_trace: howTrace
    };
  }

  function getTraceForConclusion(conclusionId, howTrace) {
    const neededTargets = new Set([conclusionId]);
    let expanded = true;

    while (expanded) {
      expanded = false;
      howTrace.forEach(function (entry) {
        if (neededTargets.has(entry.hasil_then)) {
          entry.premis_if.forEach(function (premiseId) {
            if (!neededTargets.has(premiseId)) {
              const isDerived = howTrace.some(function (candidate) {
                return candidate.hasil_then === premiseId;
              });
              if (isDerived) {
                neededTargets.add(premiseId);
                expanded = true;
              }
            }
          });
        }
      });
    }

    return howTrace.filter(function (entry) {
      return neededTargets.has(entry.hasil_then);
    });
  }

  function getWhyExplanation(kb, factId) {
    const maps = buildMaps(kb);
    const fact = maps.faktaMap.get(factId);
    if (!fact) {
      return null;
    }

    const rules = (kb.aturan || [])
      .filter(function (rule) {
        return (rule.premis_if || []).includes(factId);
      })
      .map(function (rule) {
        return {
          id_rule: rule.id_rule,
          tipe_hasil: rule.tipe_hasil,
          premis_if: rule.premis_if.slice(),
          hasil_then: rule.hasil_then,
          hasil_nama: getSymbolLabel(rule.hasil_then, maps),
          cf_pakar: Number(rule.cf_pakar),
          sumber: rule.sumber
        };
      });

    return {
      id_fakta: fact.id_fakta,
      nama: fact.nama,
      why: fact.why,
      rules: rules
    };
  }

  function validateKnowledgeBase(kb) {
    const errors = [];
    const maps = buildMaps(kb);
    const allSymbols = new Set([
      ...maps.faktaMap.keys(),
      ...maps.antaraMap.keys(),
      ...maps.akhirMap.keys()
    ]);

    const ruleIds = new Set();
    const signatures = new Set();
    const adj = new Map();
    const inDegree = new Map();

    allSymbols.forEach(function (symbol) {
      adj.set(symbol, new Set());
      inDegree.set(symbol, 0);
    });

    (kb.aturan || []).forEach(function (rule) {
      const rid = String(rule.id_rule || "").trim();
      if (!rid) {
        errors.push("ID aturan tidak boleh kosong.");
      } else if (ruleIds.has(rid)) {
        errors.push("ID aturan duplikat: " + rid + ".");
      }
      ruleIds.add(rid);

      const premis = Array.isArray(rule.premis_if) ? rule.premis_if : [];
      if (premis.length === 0) {
        errors.push("Aturan " + rid + " harus memiliki minimal satu premis.");
      }

      premis.forEach(function (p) {
        if (!maps.faktaMap.has(p) && !maps.antaraMap.has(p)) {
          errors.push("Aturan " + rid + " memiliki premis tidak valid: " + p + ".");
        }
      });

      const target = String(rule.hasil_then || "").trim();
      if (rule.tipe_hasil === "antara" && !maps.antaraMap.has(target)) {
        errors.push("Aturan " + rid + " bertipe antara tetapi hasil bukan ID kesimpulan antara.");
      } else if (rule.tipe_hasil === "akhir" && !maps.akhirMap.has(target)) {
        errors.push("Aturan " + rid + " bertipe akhir tetapi hasil bukan ID kesimpulan akhir.");
      } else if (rule.tipe_hasil !== "antara" && rule.tipe_hasil !== "akhir") {
        errors.push("Aturan " + rid + " memiliki tipe_hasil tidak valid.");
      }

      const cf = Number(rule.cf_pakar);
      if (Number.isNaN(cf) || cf <= 0 || cf > 1) {
        errors.push("Aturan " + rid + " harus memiliki cf_pakar di rentang (0, 1].");
      }

      if (!String(rule.sumber || "").trim()) {
        errors.push("Aturan " + rid + " wajib mencantumkan sumber referensi.");
      }
      if (!String(rule.penjelasan || "").trim()) {
        errors.push("Aturan " + rid + " wajib memiliki penjelasan.");
      }

      const sig = premis.slice().sort().join("&") + "->" + target;
      if (signatures.has(sig)) {
        errors.push("Aturan " + rid + " duplikat secara logika dengan aturan lain.");
      }
      signatures.add(sig);

      premis.forEach(function (p) {
        if (allSymbols.has(p) && allSymbols.has(target) && !adj.get(p).has(target)) {
          adj.get(p).add(target);
          inDegree.set(target, inDegree.get(target) + 1);
        }
      });
    });

    const queue = [];
    inDegree.forEach(function (deg, node) {
      if (deg === 0) {
        queue.push(node);
      }
    });

    let visited = 0;
    while (queue.length > 0) {
      const node = queue.shift();
      visited += 1;
      adj.get(node).forEach(function (nextNode) {
        const nextDeg = inDegree.get(nextNode) - 1;
        inDegree.set(nextNode, nextDeg);
        if (nextDeg === 0) {
          queue.push(nextNode);
        }
      });
    }

    if (visited !== allSymbols.size) {
      errors.push("Graf aturan mengandung siklus (bukan DAG murni).");
    }

    return errors;
  }

  return {
    RISK_RANK: RISK_RANK,
    combineCF: combineCF,
    roundNumber: roundNumber,
    runForwardChaining: runForwardChaining,
    getWhyExplanation: getWhyExplanation,
    validateKnowledgeBase: validateKnowledgeBase
  };
});
